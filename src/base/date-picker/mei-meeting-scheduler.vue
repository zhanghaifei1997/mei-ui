<script lang="ts">
/**
 * Ported from BoardUI `components/base/date-picker/meeting-scheduler.tsx` (MIT).
 * Figma source: Board UI → "Meeting" (node 3881:7618).
 *
 * A Calendly/Cal.com-style booking panel: host card + meeting summary on the
 * left, a single-month calendar in the middle, and a timezone / hour-format /
 * time-slot sidebar on the right. The trigger is Figma's top-right chip; the
 * panel is a portalled overlay that never affects layout.
 *
 *   <MeiMeetingScheduler v-model="slot" default-open />
 *   <MeiMeetingScheduler v-model="slot" :host="…" :meeting="…" timezone="中国标准时间" />
 *
 * Two deliberate departures from the raw Figma frame: the time-slot list is
 * generated as a real fixed 09:00–18:30 half-hour range, and of the timezone
 * and duration/language/conferencing rows only the timezone row has a chevron
 * (it is the only dropdown; the others are read-only summary rows).
 *
 * `v-model` is `{ date, time }` — a `CalendarDate` from @internationalized/date
 * and a 24h "HH:mm" string (or `null` until a slot is picked) — or `null`.
 */
export interface MeetingSchedulerHost {
  name: string;
  email: string;
  avatarInitial: string;
}

export interface MeetingSchedulerDetails {
  title: string;
  description?: string;
  durationMinutes: number;
  language?: string;
  conferencing?: string;
  /** The mark shown next to `conferencing`: an icon component or an image URL.
   *  Defaults to the Remix Google glyph. */
  conferencingIcon?: IconComponent | string;
}

export interface MeetingSchedulerValue {
  date: CalendarDate;
  /** 24h "HH:mm", or `null` when a date is picked but no time slot yet. */
  time: string | null;
}

export interface MeetingSchedulerProps {
  host?: MeetingSchedulerHost;
  meeting?: MeetingSchedulerDetails;
  timezone?: string;
  /** Controlled value (`v-model`). */
  modelValue?: MeetingSchedulerValue | null;
  /** React Aria spelling of the controlled value. */
  value?: MeetingSchedulerValue | null;
  defaultValue?: MeetingSchedulerValue | null;
  /** Render the panel open on mount. Default `false`. */
  defaultOpen?: boolean;
  /** Controlled open state; `undefined` keeps the trigger in charge. */
  isOpen?: boolean;
  /** The same, as `v-model:open` binds it. */
  open?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  /** Accessible name of the dialog. Default "预约会议". */
  ariaLabel?: string;
  /** Trigger button text. Default "预约会议". */
  triggerLabel?: string;
}

const DEFAULT_HOST: MeetingSchedulerHost = {
  name: '李思远',
  email: 'hi@mertcan.works',
  avatarInitial: '李',
};

const DEFAULT_MEETING: MeetingSchedulerDetails = {
  title: '30 分钟初次沟通',
  description: '聊聊你的设计需求，以及我们可以如何合作 🥳',
  durationMinutes: 30,
  language: '中文',
  conferencing: 'Google Meet',
};

/** A real fixed 09:00–18:30 half-hour range. */
const TIME_SLOTS: string[] = [];
for (let minutes = 9 * 60; minutes <= 18 * 60 + 30; minutes += 30) {
  TIME_SLOTS.push(`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`);
}

/** `HH:mm` on a 24-hour clock, `上午9:30` / `下午2:05` on a 12-hour one. */
export function formatTimeSlot(time: string, use24h: boolean): string {
  const [h, m] = time.split(':').map(Number);
  if (use24h) return time;
  const period = (h ?? 0) >= 12 ? '下午' : '上午';
  const hour12 = (h ?? 0) % 12 === 0 ? 12 : (h ?? 0) % 12;
  return `${period}${hour12}:${String(m ?? 0).padStart(2, '0')}`;
}

export const MEETING_SCHEDULER_DEFAULTS = {
  host: DEFAULT_HOST,
  meeting: DEFAULT_MEETING,
  timezone: '中国标准时间',
  ariaLabel: '预约会议',
  triggerLabel: '预约会议',
} as const;
</script>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useAttrs, watch } from 'vue';
import { CalendarRoot } from 'reka-ui';
import { CalendarDate, getLocalTimeZone, today } from '@internationalized/date';
import { RiCalendarLine, RiFlagLine, RiGlobalLine, RiGoogleFill } from '@/icons/generated/index';
import { ChevronDownSmall } from '@/foundations/icons/chevrons';
import { slideBoth } from '@/aria/animate';
import MeiFloatingPanel from '@/aria/floating/mei-floating-panel.vue';
import { provideFloatingAnchor } from '@/aria/island';
import { OVERLAY_DEFAULTS, useOverlayTriggerState } from '@/aria/overlay-state';
import { useFormat } from '@/foundations/format';
import { useLocale } from '@/foundations/direction/direction';
import { cx } from '@/utils/cx';
import type { IconComponent } from '@/icons/create-icon';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiMonthPanel from './mei-month-panel.vue';
import { popoverClassName, triggerButtonClassName, usesLatinWeekdays } from './date-picker-styles';

defineOptions({ name: 'MeiMeetingScheduler', inheritAttrs: false });

const props = withDefaults(defineProps<MeetingSchedulerProps>(), {
  modelValue: undefined,
  value: undefined,
  defaultValue: null,
  host: () => MEETING_SCHEDULER_DEFAULTS.host,
  meeting: () => MEETING_SCHEDULER_DEFAULTS.meeting,
  timezone: MEETING_SCHEDULER_DEFAULTS.timezone,
  ariaLabel: MEETING_SCHEDULER_DEFAULTS.ariaLabel,
  triggerLabel: MEETING_SCHEDULER_DEFAULTS.triggerLabel,
  ...OVERLAY_DEFAULTS,
});
const emit = defineEmits<{
  'update:modelValue': [value: MeetingSchedulerValue | null];
  change: [value: MeetingSchedulerValue | null];
  'update:isOpen': [value: boolean];
}>();
const attrs = useAttrs();
const format = useFormat();
const locale = useLocale();

const ownTrigger = shallowRef<HTMLElement | null>(null);
const anchor = provideFloatingAnchor(shallowRef<HTMLElement | null>(null));
watch(
  ownTrigger,
  (element) => {
    anchor.value = element;
  },
  { flush: 'post' },
);

const state = useOverlayTriggerState({
  get isOpen() {
    return props.isOpen ?? props.open;
  },
  get defaultOpen() {
    // Never open on the very first paint: a ~700px panel in it makes mobile
    // Safari lay the page out to that width and keep the zoom-out after the
    // panel closes. It opens post-mount instead, on viewports wide enough.
    return false;
  },
  onOpenChange: (open) => {
    props.onOpenChange?.(open);
    emit('update:isOpen', open);
  },
});
onMounted(() => {
  if (props.defaultOpen && typeof window !== 'undefined' && window.matchMedia('(min-width: 640px)').matches) state.open();
});

// The value lives here unless the consumer controls it
const isControlled = computed(() => props.modelValue !== undefined || props.value !== undefined);
const startValue = (): MeetingSchedulerValue | null => props.defaultValue ?? { date: today(getLocalTimeZone()), time: null };
const internal = shallowRef<MeetingSchedulerValue | null>(startValue());
const committed = computed<MeetingSchedulerValue | null>(() =>
  isControlled.value ? ((props.modelValue !== undefined ? props.modelValue : props.value) ?? null) : internal.value,
);
const pending = shallowRef<MeetingSchedulerValue | null>(committed.value);
const openKey = ref(0);
const toggle = () => {
  if (!state.isOpen.value) pending.value = committed.value;
  state.toggle();
};
watch(
  () => state.isOpen.value,
  (open) => {
    if (open) openKey.value += 1;
  },
);

const use24h = ref(true);
const commit = () => {
  const next = pending.value;
  if (!next?.time) return;
  if (!isControlled.value) internal.value = next;
  emit('update:modelValue', next);
  emit('change', next);
  state.close();
};

const tz = getLocalTimeZone();
/** The weekday of the day chip, `周日` … `周六` (0 is Sunday). */
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const;
const chip = computed(() =>
  pending.value
    ? {
        date: format.date(pending.value.date.toDate(tz), 'date'),
        time: pending.value.time ? formatTimeSlot(pending.value.time, use24h.value) : '选择时间',
      }
    : null,
);
const dayChip = computed(() =>
  pending.value
    ? {
        weekday: WEEKDAYS[pending.value.date.toDate(tz).getDay()],
        day: pending.value.date.day,
      }
    : null,
);
const pickDate = (date: unknown) => {
  pending.value = { date: date as CalendarDate, time: pending.value?.time ?? null };
};
const pickTime = (slot: string) => {
  pending.value = { date: pending.value?.date ?? today(getLocalTimeZone()), time: slot };
};
const slotClasses = (slot: string) =>
  cx(
    'w-full shrink-0 cursor-pointer rounded-2lg px-2 py-1.5 text-center text-body-medium text-text-primary transition-colors duration-150 ease',
    pending.value?.time === slot ? 'bg-background-tertiary-default' : 'hover:bg-background-secondary-hover',
  );
const hourClasses = (selected: boolean) =>
  cx(
    'cursor-pointer rounded-md px-2.5 py-1 text-body-medium transition-colors duration-150 ease',
    selected ? 'bg-background-primary-default text-text-primary shadow-2xs' : 'text-text-secondary hover:text-text-primary',
  );
const conferencingIcon = computed<IconComponent | null>(() => {
  const icon = props.meeting.conferencingIcon;
  if (typeof icon === 'string') {
    return null;
  }
  return icon ?? RiGoogleFill;
});
const conferencingImage = computed(() => (typeof props.meeting.conferencingIcon === 'string' ? props.meeting.conferencingIcon : null));

const weekdayFormat = computed(() => (usesLatinWeekdays(locale.value) ? 'short' : 'narrow'));
const summary = slideBoth({ distance: 8 });

const triggerClasses = computed(() => cx(triggerButtonClassName, attrs.class as string | undefined));
</script>

<template>
  <button
    :ref="(element) => (ownTrigger = element as HTMLElement | null)"
    type="button"
    :class="triggerClasses"
    @click="toggle"
  >
    <RiCalendarLine class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
    <span class="flex items-center justify-center whitespace-nowrap px-1 text-body-medium text-text-primary">{{ props.triggerLabel }}</span>
    <ChevronDownSmall :class="cx('size-4 shrink-0 text-text-secondary transition-transform duration-200 ease', state.isOpen.value && 'rotate-180')" />
  </button>

  <MeiFloatingPanel
    :open="state.isOpen.value"
    placement="bottom end"
    :offset="8"
    :exit-ms="150"
    :class="popoverClassName"
    @dismiss="state.close()"
  >
    <div role="dialog" :aria-label="props.ariaLabel" class="outline-none">
      <CalendarRoot
        :key="openKey"
        :model-value="pending?.date"
        :locale="locale"
        :weekday-format="weekdayFormat"
        :calendar-label="props.ariaLabel"
        @update:model-value="pickDate"
      >
        <div class="flex h-[429px] gap-4">
          <!-- Host + meeting summary -->
          <div class="flex w-[207px] shrink-0 flex-col gap-4 py-4 ps-4">
            <div class="flex flex-col items-start gap-2">
              <MeiAvatar size="md" color="blue" :initials="props.host.avatarInitial" />
              <div class="flex flex-col text-body-medium">
                <span class="text-text-primary">{{ props.host.name }}</span>
                <span class="text-text-secondary">{{ props.host.email }}</span>
              </div>
            </div>
            <div class="flex flex-col gap-1">
              <p class="text-title-3-medium text-text-primary">{{ props.meeting.title }}</p>
              <p v-if="props.meeting.description" class="text-body-2-medium text-text-secondary">{{ props.meeting.description }}</p>
            </div>
            <div class="mt-auto flex flex-col gap-3">
              <div class="flex items-center gap-[5px] text-body-medium text-text-primary">
                <RiGlobalLine class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
                {{ props.meeting.durationMinutes }} 分钟
              </div>
              <div v-if="props.meeting.language" class="flex items-center gap-[5px] text-body-medium text-text-primary">
                <RiFlagLine class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
                {{ props.meeting.language }}
              </div>
              <div v-if="props.meeting.conferencing" class="flex items-center gap-[5px] text-body-medium text-text-primary">
                <img v-if="conferencingImage" :src="conferencingImage" alt="" width="20" height="20" class="size-5 shrink-0" />
                <component :is="conferencingIcon" v-else class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
                {{ props.meeting.conferencing }}
              </div>
            </div>
          </div>

          <!-- Calendar + footer -->
          <div class="flex flex-col gap-3 pt-2 pb-3">
            <MeiMonthPanel :offset="0" show-prev show-next />
            <div class="flex items-center justify-between">
              <Transition :css="false" @enter="summary.onEnter" @leave="summary.onLeave">
                <span v-if="chip" class="flex items-center gap-1.5 rounded-2lg border border-border-button-default bg-background-primary-default px-2 py-2 text-body-medium text-text-primary shadow-xs">
                  <span>{{ chip.date }}</span>
                  <span class="text-text-secondary">{{ chip.time }}</span>
                </span>
              </Transition>
              <MeiButton :disabled="!pending?.time" @click="commit">发送会议邀请</MeiButton>
            </div>
          </div>

          <!-- Timezone + hour format + time slots -->
          <div class="flex h-full w-[170px] shrink-0 flex-col gap-3 overflow-hidden pt-4 pe-4">
            <button type="button" class="flex cursor-pointer items-center justify-between rounded-2lg outline-none">
              <span class="flex items-center gap-[5px] text-body-medium text-text-primary">
                <RiGlobalLine class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
                {{ props.timezone }}
              </span>
              <ChevronDownSmall class="size-4 shrink-0 text-text-secondary" />
            </button>

            <div class="flex items-center justify-between">
              <span v-if="dayChip" class="inline-flex items-center gap-[3px] rounded-2lg bg-background-tertiary-default px-2 py-1 text-body-medium">
                <span class="text-text-primary">{{ dayChip.weekday }}</span>
                <span class="text-text-secondary">{{ dayChip.day }}</span>
              </span>
              <div class="flex shrink-0 items-start gap-0.5 rounded-2lg">
                <button type="button" :class="hourClasses(!use24h)" @click="use24h = false">12h</button>
                <button type="button" :class="hourClasses(use24h)" @click="use24h = true">24h</button>
              </div>
            </div>

            <div
              class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-3"
              style="mask-image: linear-gradient(to bottom, transparent, black 16px, black 100%); -webkit-mask-image: linear-gradient(to bottom, transparent, black 16px, black 100%)"
            >
              <button v-for="slot in TIME_SLOTS" :key="slot" type="button" :class="slotClasses(slot)" @click="pickTime(slot)">
                {{ formatTimeSlot(slot, use24h) }}
              </button>
            </div>
          </div>
        </div>
      </CalendarRoot>
    </div>
  </MeiFloatingPanel>
</template>
