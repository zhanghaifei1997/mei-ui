<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's Calendar.
 *
 * A month at a glance. A heading with the month's name; on the right a bell,
 * an inbox, a month switcher and "新建活动". Under them a grid of day cards
 * — the days either side of the month in a quieter grey — with the events of
 * each day as tinted pills along its bottom. A day with more events than
 * `max-visible` folds the rest into "+N 更多"; a pill opens the event's
 * details next to it: when and where, who is coming, the code to join with.
 *
 *   const [date, setDate] = useState(new Date(2026, 7, 1));
 *   <MeiCalendar v-model:date="date" :events="events" :inbox="feed" :notifications="4" @new-event="create" />
 *
 * The bell and the inbox show a feed when one is passed and only raise an
 * event otherwise. Every date is local: the grid is built from `startOfDay`s.
 */
import type { CalendarDay, CalendarEvent, CalendarInboxItem, CalendarTone } from './calendar-model';

export interface CalendarProps {
  events?: CalendarEvent[];
  /** The month shown (`v-model:date`): any day of it. */
  date?: Date | string;
  defaultDate?: Date | string;
  /** 0 Sunday (default) to 6 Saturday. */
  weekStartsOn?: number;
  /** Always six rows, so the grid keeps its height from month to month. */
  fixedWeeks?: boolean;
  /** Pills shown in a day before the rest fold into "+2 更多". Default 4. */
  maxVisible?: number;
  /** What counts as today. Default the real date. */
  today?: Date | string;
  /** The feed behind the inbox button. Without it the button only raises `openInbox`. */
  inbox?: CalendarInboxItem[];
  /** The feed behind the bell, or just its number. */
  notifications?: CalendarInboxItem[] | number;
  /** For the month's name, the weekdays and the times. Default the island's locale. */
  locale?: string;
  /** A 12-hour clock in the times. Default the locale's. */
  hour12?: boolean;
  ariaLabel?: string;
  labels?: CalendarLabels;
}

export interface CalendarLabels {
  /** The heading. Default "2026年8月". */
  title?: (year: number, month: number) => string;
  /** The switcher's text. Default the heading. */
  switcher?: (date: Date) => string;
  weekday?: (index: 0 | 1 | 2 | 3 | 4 | 5 | 6) => string;
  today?: string;
  previousMonth?: string;
  nextMonth?: string;
  previousYear?: string;
  nextYear?: string;
  pickMonth?: string;
  newEvent?: string;
  inbox?: string;
  notifications?: string;
  more?: (count: number) => string;
  /** The word after the number: "+2 更多". Default "更多". */
  moreLabel?: string;
  time?: (date: Date) => string;
  allDay?: string;
  attendee?: string;
  attendees?: string;
  meetingCode?: string;
  copyCode?: string;
  join?: string;
  close?: string;
}

/** The pill's tint. `background` and `text` are class strings, so Tailwind sees them whole. */
const TONES: Record<CalendarTone, { pill: string }> = {
  lime: { pill: 'bg-lime-100 text-lime-700 dark:bg-lime-500/15 dark:text-lime-300' },
  green: { pill: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
  blue: { pill: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
  violet: { pill: 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' },
  pink: { pill: 'bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300' },
  orange: { pill: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300' },
};
</script>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, useAttrs, watch } from 'vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import MeiPopover from '@/base/popover/mei-popover.vue';
import { useControllable } from '@/aria/controllable';
import { formatMonth, useFormat } from '@/foundations/format';
import {
  RiAddLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCalendar2Line,
  RiInboxArchiveLine,
  RiNotification3Line,
} from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import {
  addMonths,
  calendarDate,
  calendarMonth,
  calendarWeekdays,
  eventStart,
  formatCalendarDay,
  formatCalendarMonth,
  formatCalendarTime,
  startOfMonth,
  type CalendarGridOptions,
} from './calendar-model';
import MeiCalendarEventDetail from './mei-calendar-event-detail.vue';

defineOptions({ name: 'MeiCalendar', inheritAttrs: false });

const props = withDefaults(defineProps<CalendarProps>(), {
  events: () => [],
  date: undefined,
  defaultDate: undefined,
  weekStartsOn: 0,
  fixedWeeks: false,
  maxVisible: 4,
  today: undefined,
  inbox: undefined,
  notifications: undefined,
  locale: undefined,
  hour12: undefined,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:date': [date: Date];
  dateChange: [date: Date];
  /** An event's pill was pressed; its details open too. */
  selectEvent: [event: CalendarEvent];
  /** A day's card, or its "新建活动", was pressed. */
  selectDay: [date: Date];
  newEvent: [];
  /** The bell was pressed and had no feed to show. */
  openNotifications: [];
  /** The inbox was pressed and had no feed to show. */
  openInbox: [];
  selectInboxItem: [item: CalendarInboxItem];
  /** "加入" on an event without an address. */
  join: [event: CalendarEvent];
}>();
const attrs = useAttrs();
const format = useFormat();

/* ------------------------------------------------------------ the month */

const realToday = () => new Date();
const shown = useControllable<Date>(
  () => (props.date === undefined ? undefined : calendarDate(props.date)),
  () => (props.defaultDate === undefined ? realToday() : calendarDate(props.defaultDate)),
  (next) => {
    emit('update:date', next);
    emit('dateChange', next);
  },
);
const today = computed(() => (props.today === undefined ? realToday() : calendarDate(props.today)));
/** The calendar's own locale when it names one, the island's otherwise. */
const locale = computed(() => props.locale ?? format.locale.value);
const gridOptions = computed<CalendarGridOptions>(() => ({ weekStartsOn: props.weekStartsOn, today: today.value, fixedWeeks: props.fixedWeeks }));
const days = computed(() => calendarMonth(shown.value, props.events, gridOptions.value));
const weekdays = computed(() => calendarWeekdays(props.weekStartsOn, locale.value));

const title = computed(() =>
  props.labels?.title ? props.labels.title(shown.value.getFullYear(), shown.value.getMonth() + 1) : formatCalendarMonth(shown.value, locale.value),
);
const switcherLabel = computed(() => (props.labels?.switcher ? props.labels.switcher(shown.value) : title.value));
const weekdayLabel = (index: number) => props.labels?.weekday?.(index as 0 | 1 | 2 | 3 | 4 | 5 | 6) ?? weekdays.value[index] ?? '';

const go = (count: number) => {
  shown.value = addMonths(shown.value, count);
};
const backToday = () => {
  shown.value = startOfMonth(today.value);
};

/* --------------------------------------------------- an event's details */

const detailOpen = ref(false);
const detailEvent = shallowRef<CalendarEvent | null>(null);
const detailAnchor = shallowRef<HTMLElement | null>(null);
/** Next to `anchor`, or next to the event's own pill when the anchor is gone from the page. */
const openDetail = (event: CalendarEvent, anchor: HTMLElement) => {
  const target = anchor.isConnected ? anchor : eventPill.value.get(event.id);
  if (!target) return;
  detailEvent.value = event;
  detailAnchor.value = target;
  detailOpen.value = true;
};
const pressEvent = (event: CalendarEvent, anchor: HTMLElement) => {
  emit('selectEvent', event);
  openDetail(event, anchor);
};

/* ------------------------------------------------- a day's folded events */

const moreOpen = ref(false);
const moreAnchor = shallowRef<HTMLElement | null>(null);
const moreDay = shallowRef<CalendarDay | null>(null);
const openMore = (day: CalendarDay, anchor: HTMLElement) => {
  moreDay.value = day;
  moreAnchor.value = anchor;
  moreOpen.value = true;
};
/** From the folded list into the event's details, next to the "N more" button: the list itself is closing. */
const pickFolded = (event: CalendarEvent) => {
  moreOpen.value = false;
  pressEvent(event, moreAnchor.value ?? document.body);
};
const dayLabel = (day: CalendarDay) => formatCalendarDay(day.date, locale.value);
/** The pill of each event on screen, by event id: the anchor for details opened from a feed. */
const eventPill = shallowRef(new Map<string, HTMLElement>());
const pillRef = (id: string, element: unknown) => {
  if (element instanceof HTMLElement) eventPill.value.set(id, element);
  else eventPill.value.delete(id);
};
const moreLabel = (count: number) => (props.labels?.more ? props.labels.more(count) : `+${count} ${props.labels?.moreLabel ?? '更多'}`);
const timeOf = (event: CalendarEvent) =>
  props.labels?.time ? props.labels.time(eventStart(event)) : formatCalendarTime(eventStart(event), locale.value, props.hour12);
const monthOf = (date: Date) => `${date.getFullYear()}-${date.getMonth()}`;

// Another month: whatever was open belongs to this one
watch(
  () => monthOf(shown.value),
  () => {
    detailOpen.value = false;
    moreOpen.value = false;
  },
);

/* -------------------------------------------------------- the month picker */

const pickerOpen = ref(false);
const pickerYear = ref(shown.value.getFullYear());
const MONTHS = computed(() => Array.from({ length: 12 }, (_, index) => formatMonth(index + 1, locale.value)));
watch(pickerOpen, (open) => {
  if (open) pickerYear.value = shown.value.getFullYear();
});
const pickMonth = (month: number) => {
  shown.value = new Date(pickerYear.value, month, 1);
  pickerOpen.value = false;
};

/* --------------------------------------------------------- bell and inbox */

const inboxItems = computed(() => (Array.isArray(props.inbox) ? props.inbox : []));
const notificationItems = computed(() => (Array.isArray(props.notifications) ? props.notifications : []));
const unreadCount = (items: CalendarInboxItem[]) => items.filter((item) => item.unread).length;
const inboxBadge = computed(() => unreadCount(inboxItems.value));
const notificationBadge = computed(() =>
  typeof props.notifications === 'number' ? props.notifications : unreadCount(notificationItems.value),
);
const badgeText = (count: number) => (count > 99 ? '99+' : String(count));

/** A feed item: the host hears of it, and the event it is about opens next to its pill. */
const chooseFeedItem = async (item: CalendarInboxItem) => {
  emit('selectInboxItem', item);
  const event = item.eventId === undefined ? undefined : props.events.find((entry) => entry.id === item.eventId);
  if (!event) return;
  const start = eventStart(event);
  // Turn to the event's month only when it is another one; the pills render before there is anything to anchor to
  if (monthOf(start) !== monthOf(shown.value)) shown.value = startOfMonth(start);
  await nextTick();
  const anchor = eventPill.value.get(event.id);
  if (anchor) openDetail(event, anchor);
};

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-bind="restAttrs" :class="cx('flex w-full min-w-0 flex-col gap-2', attrs.class as string | undefined)">
    <!-- Heading and actions -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h2 class="px-1 text-[20px]/[26px] font-medium whitespace-nowrap text-text-primary">{{ title }}</h2>
      <div class="flex items-center gap-2">
        <!-- The bell -->
        <MeiDropdown v-if="Array.isArray(props.notifications)">
          <MeiDropdownTrigger
            class="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-border-button-default bg-foreground-full text-foreground-icon-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            :aria-label="props.labels?.notifications ?? '通知'"
          >
            <RiNotification3Line class="size-5" aria-hidden="true" />
            <span
              v-if="notificationBadge > 0"
              class="absolute -top-1.5 -right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[11px]/4 font-semibold text-white"
            >
              {{ badgeText(notificationBadge) }}
            </span>
          </MeiDropdownTrigger>
          <MeiDropdownPopover :aria-label="props.labels?.notifications ?? '通知'" panel-class-name="w-[300px]">
            <MeiDropdownGroup>
              <MeiDropdownItem v-for="item in notificationItems" :key="item.id" class="items-start px-2 py-2" @select="chooseFeedItem(item)">
                <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span class="flex items-center gap-1.5">
                    <span v-if="item.unread" class="size-1.5 shrink-0 rounded-full bg-accent-500" aria-hidden="true" />
                    <span class="truncate text-body-medium text-text-primary">{{ item.title }}</span>
                  </span>
                  <span v-if="item.description" class="line-clamp-2 text-caption-1-regular text-text-tertiary">{{ item.description }}</span>
                </span>
                <span v-if="item.time" class="shrink-0 text-caption-1-regular text-text-tertiary">{{ item.time }}</span>
              </MeiDropdownItem>
              <p v-if="!notificationItems.length" class="px-2 py-6 text-center text-caption-1-regular text-text-tertiary">暂无新动态</p>
            </MeiDropdownGroup>
          </MeiDropdownPopover>
        </MeiDropdown>
        <button
          v-else
          type="button"
          class="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-border-button-default bg-foreground-full text-foreground-icon-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :aria-label="props.labels?.notifications ?? '通知'"
          @click="emit('openNotifications')"
        >
          <RiNotification3Line class="size-5" aria-hidden="true" />
          <span
            v-if="notificationBadge > 0"
            class="absolute -top-1.5 -right-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[11px]/4 font-semibold text-white"
          >
            {{ badgeText(notificationBadge) }}
          </span>
        </button>

        <!-- The inbox -->
        <MeiDropdown v-if="props.inbox">
          <MeiDropdownTrigger
            class="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-border-button-default bg-foreground-full text-foreground-icon-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            :aria-label="props.labels?.inbox ?? '收件箱'"
          >
            <RiInboxArchiveLine class="size-5" aria-hidden="true" />
          </MeiDropdownTrigger>
          <MeiDropdownPopover :aria-label="props.labels?.inbox ?? '收件箱'" panel-class-name="w-[320px]">
            <MeiDropdownGroup :label="`${props.labels?.inbox ?? '收件箱'}${inboxBadge ? ` · ${inboxBadge}` : ''}`">
              <MeiDropdownItem v-for="item in inboxItems" :key="item.id" class="items-start px-2 py-2" @select="chooseFeedItem(item)">
                <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span class="flex items-center gap-1.5">
                    <span v-if="item.unread" class="size-1.5 shrink-0 rounded-full bg-accent-500" aria-hidden="true" />
                    <span class="truncate text-body-medium text-text-primary">{{ item.title }}</span>
                  </span>
                  <span v-if="item.description" class="line-clamp-2 text-caption-1-regular text-text-tertiary">{{ item.description }}</span>
                </span>
                <span v-if="item.time" class="shrink-0 text-caption-1-regular text-text-tertiary">{{ item.time }}</span>
              </MeiDropdownItem>
              <p v-if="!inboxItems.length" class="px-2 py-6 text-center text-caption-1-regular text-text-tertiary">暂无新动态</p>
            </MeiDropdownGroup>
          </MeiDropdownPopover>
        </MeiDropdown>
        <button
          v-else
          type="button"
          class="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-border-button-default bg-foreground-full text-foreground-icon-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :aria-label="props.labels?.inbox ?? '收件箱'"
          @click="emit('openInbox')"
        >
          <RiInboxArchiveLine class="size-5" aria-hidden="true" />
        </button>

        <!-- The month switcher: a step either way, and the name opens a picker -->
        <div class="flex h-9 items-center overflow-hidden rounded-[10px] border border-border-button-default bg-foreground-full text-foreground-icon-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
          <button
            type="button"
            class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[3px] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-40"
            :aria-label="props.labels?.previousMonth ?? '上个月'"
            @click="go(-1)"
          >
            <RiArrowLeftSLine class="size-4" aria-hidden="true" />
          </button>
          <MeiDropdown v-model:is-open="pickerOpen">
            <MeiDropdownTrigger
              class="min-w-0 flex-1 cursor-pointer truncate px-1 text-body-medium whitespace-nowrap text-foreground-icon-primary outline-none hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              :class="pickerOpen && 'bg-background-primary-hover'"
              :aria-label="props.labels?.pickMonth ?? '选择月份'"
            >
              {{ switcherLabel }}
            </MeiDropdownTrigger>
            <MeiDropdownPopover :aria-label="props.labels?.pickMonth ?? '选择月份'" panel-class-name="w-[252px]" dialog-class-name="gap-2">
              <div class="flex items-center justify-between px-1 pt-1">
                <button
                  type="button"
                  class="flex size-7 cursor-pointer items-center justify-center rounded-[3px] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  :aria-label="props.labels?.previousYear ?? '上一年'"
                  @click="pickerYear -= 1"
                >
                  <RiArrowLeftSLine class="size-4" aria-hidden="true" />
                </button>
                <span class="text-body-medium tabular-nums text-text-primary">{{ pickerYear }}</span>
                <button
                  type="button"
                  class="flex size-7 cursor-pointer items-center justify-center rounded-[3px] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  :aria-label="props.labels?.nextYear ?? '下一年'"
                  @click="pickerYear += 1"
                >
                  <RiArrowRightSLine class="size-4" aria-hidden="true" />
                </button>
              </div>
              <div role="listbox" class="grid grid-cols-4 gap-1 px-1" :aria-label="props.labels?.pickMonth ?? '选择月份'">
                <button
                  v-for="(month, index) in MONTHS"
                  :key="month"
                  type="button"
                  role="option"
                  class="h-8 cursor-pointer rounded-lg text-body-regular outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring aria-selected:bg-accent-500 aria-selected:text-white aria-selected:hover:bg-accent-500"
                  :aria-selected="pickerYear === shown.getFullYear() && index === shown.getMonth()"
                  @click="pickMonth(index)"
                >
                  {{ month }}
                </button>
              </div>
              <button
                type="button"
                class="mx-1 mb-1 flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-body-medium text-accent-600 outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring dark:text-accent-400"
                @click="backToday(); pickerOpen = false"
              >
                <RiCalendar2Line class="size-4" aria-hidden="true" />
                {{ props.labels?.today ?? '今天' }}
              </button>
            </MeiDropdownPopover>
          </MeiDropdown>
          <button
            type="button"
            class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-[3px] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-40"
            :aria-label="props.labels?.nextMonth ?? '下个月'"
            @click="go(1)"
          >
            <RiArrowRightSLine class="size-4" aria-hidden="true" />
          </button>
        </div>

        <MeiButton :leading-icon="RiAddLine" @click="emit('newEvent')">{{ props.labels?.newEvent ?? '新建活动' }}</MeiButton>
      </div>
    </div>

    <!-- The grid -->
    <div role="grid" class="grid grid-cols-7 gap-2" :aria-label="props.ariaLabel ?? title">
      <div v-for="(weekday, index) in weekdays" :key="weekday" role="row" class="contents">
        <div role="columnheader" class="flex h-[26px] items-center justify-center rounded-xl text-[13px]/4 text-foreground-icon-secondary">
          {{ weekdayLabel(index) }}
        </div>
      </div>

      <div v-for="day in days" :key="day.key" role="row" class="contents">
        <div
          role="gridcell"
          class="flex min-h-32 cursor-pointer flex-col overflow-hidden rounded-xl outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :class="day.inMonth ? 'bg-foreground-full hover:bg-background-primary-hover' : 'bg-background-primary-active'"
          :aria-label="dayLabel(day)"
          :aria-current="day.isToday ? 'date' : undefined"
          tabindex="0"
          @click="emit('selectDay', day.date)"
        >
          <!-- Today's number sits in a disc; the others keep the same box, so the column lines up -->
          <span class="pt-1 pr-2.5 pb-0 pl-1">
            <span
              class="flex size-6 items-center justify-center rounded-full text-[13px]/4 font-medium"
              :class="[day.inMonth ? 'text-foreground-icon-secondary' : 'text-foreground-icon-tertiary', day.isToday && 'bg-accent-500 font-semibold text-white']"
            >
              {{ day.dayOfMonth }}
            </span>
          </span>

          <div class="mt-auto flex flex-col gap-1 px-2 pb-2">
            <button
              v-if="day.events.length > props.maxVisible"
              type="button"
              class="self-start cursor-pointer rounded px-1 text-[12px]/[16px] font-medium text-foreground-icon-tertiary outline-none transition-colors hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              :aria-label="moreLabel(day.events.length - props.maxVisible)"
              :aria-expanded="moreOpen && moreDay?.key === day.key"
              @click.stop="openMore(day, $event.currentTarget as HTMLElement)"
            >
              {{ moreLabel(day.events.length - props.maxVisible) }}
            </button>
            <template v-for="event in day.events.slice(0, props.maxVisible)" :key="`${day.key}-${event.id}`">
              <button
                :ref="(element) => pillRef(event.id, element)"
                type="button"
                class="flex w-full cursor-pointer items-center justify-between gap-1 rounded-md px-1.5 py-0.5 text-left outline-none transition-[filter,box-shadow] duration-150 hover:brightness-95 focus-visible:ring-2 focus-visible:ring-border-focus-ring dark:hover:brightness-110"
                :class="cx(TONES[event.tone ?? 'blue'].pill, detailOpen && detailEvent?.id === event.id && 'ring-2 ring-border-focus-ring')"
                :aria-label="event.title"
                @click.stop="pressEvent(event, $event.currentTarget as HTMLElement)"
              >
                <span class="min-w-0 truncate text-[13px]/[12px] font-medium">{{ event.title }}</span>
                <span v-if="!event.allDay" class="shrink-0 text-[12px]/4 font-medium tracking-[0.15px] opacity-70 tabular-nums">{{ timeOf(event) }}</span>
              </button>
            </template>
          </div>
        </div>
      </div>
    </div>

    <!-- A day's folded events -->
    <MeiPopover v-model:open="moreOpen" :trigger="moreAnchor" placement="bottom start" class="w-64" :aria-label="moreDay ? dayLabel(moreDay) : undefined">
      <div class="flex flex-col gap-1">
        <p class="px-1 text-caption-1-medium text-text-tertiary">{{ moreDay ? dayLabel(moreDay) : '' }}</p>
        <button
          v-for="event in moreDay?.events ?? []"
          :key="event.id"
          type="button"
          class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :class="TONES[event.tone ?? 'blue'].pill"
          @click="pickFolded(event)"
        >
          <span class="min-w-0 truncate text-[13px]/4 font-medium">{{ event.title }}</span>
          <span v-if="!event.allDay" class="shrink-0 text-[12px]/4 opacity-70 tabular-nums">{{ timeOf(event) }}</span>
        </button>
      </div>
    </MeiPopover>

    <!-- An event's details -->
    <MeiPopover v-model:open="detailOpen" :trigger="detailAnchor" placement="bottom start" class="w-80" :aria-label="detailEvent?.title">
      <MeiCalendarEventDetail
        v-if="detailEvent"
        :event="detailEvent"
        :locale="locale"
        :labels="props.labels"
        @join="
          (event) => {
            detailOpen = false;
            emit('join', event);
          }
        "
        @close="detailOpen = false"
      />
    </MeiPopover>
  </div>
</template>
