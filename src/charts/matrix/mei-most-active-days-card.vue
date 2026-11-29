<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's MostActiveDaysCard.
 *
 * A calendar that scrolls month by month, every day carrying a miniature of
 * the activity rings (see MeiActivityRingsCard). The pill in the heading
 * follows the month in view and steps a month either way; a day is chosen
 * with a press, and its rings are then the other card's to draw.
 *
 *   const days = [{ date: "2026-07-10", rings: [0.72, 0.55, 0.9], value: 6420 }];
 *   <MeiMostActiveDaysCard v-model:date="date" :days="days" :today="today" @date-change="(day) => show(day)" />
 */
import type { ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export interface ActiveDay {
  date: Date | string;
  /** How far each ring is, 0–1; the first is the outer ring. */
  rings: number[];
  /** The day's own figure (its steps); the card's figure adds the days up. */
  value?: number;
}

export interface MostActiveDaysCardProps {
  days?: ActiveDay[];
  /** The chosen day (`v-model:date`); `null` is none. */
  date?: Date | string | null;
  defaultDate?: Date | string;
  /** What counts as today; the days after it wait, faded. Default the real date. */
  today?: Date | string;
  /** 0 Sunday (default) to 6 Saturday. */
  weekStartsOn?: number;
  title?: string;
  /** A note beside the figure. Default "总步数". */
  caption?: string;
  format?: (value: number) => string;
  /** The scrolling calendar's height in px. Default 420. */
  height?: number;
  ariaLabel?: string;
  labels?: MostActiveDaysLabels;
}

export interface MostActiveDaysLabels extends ChartCardShellLabels {
  previousMonth?: string;
  nextMonth?: string;
  month?: (year: number, month: number) => string;
  weekday?: (weekday: number) => string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import { RiArrowLeftSLine, RiArrowRightSLine } from '@/icons/generated/index';
import { useFormat } from '@/foundations/format';
import { calendarDate, calendarDayKey, sameDay, startOfDay } from '@/blocks/calendar/calendar-model';
import { arcPath, clamp } from '@/charts/shared/chart-geometry';
import { chartColor, formatInteger, trackColor } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import { useControllable } from '@/aria/controllable';

defineOptions({ name: 'MeiMostActiveDaysCard' });

const props = withDefaults(defineProps<MostActiveDaysCardProps>(), {
  days: () => [],
  date: undefined,
  defaultDate: undefined,
  today: undefined,
  weekStartsOn: 0,
  title: undefined,
  caption: undefined,
  format: undefined,
  height: 420,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:date': [date: Date];
  dateChange: [day: ActiveDay];
  hover: [day: ActiveDay | null];
}>();
const format = useFormat();

/* The days, in order, with their dates read */
type Entry = ActiveDay & { date: Date; key: string };
const entries = computed<Entry[]>(() =>
  props.days
    .map((day) => {
      const date = calendarDate(day.date);
      return { ...day, date, key: calendarDayKey(date) };
    })
    .sort((a, b) => a.date.getTime() - b.date.getTime()),
);
const byKey = computed(() => new Map(entries.value.map((day) => [day.key, day])));
const today = computed(() => startOfDay(props.today === undefined ? new Date() : calendarDate(props.today)));

/* The chosen day: a date passed in is controlled, `null` is "none chosen" */
const chosen = useControllable<string | null>(
  () => (props.date === undefined ? undefined : props.date === null ? null : calendarDayKey(calendarDate(props.date))),
  () => (props.defaultDate === undefined ? null : calendarDayKey(calendarDate(props.defaultDate))),
  (key) => {
    const day = key === null ? undefined : byKey.value.get(key);
    emit('update:date', day ? day.date : new Date());
    if (day) emit('dateChange', day);
  },
);
const chosenDay = computed(() => (chosen.value === null ? undefined : byKey.value.get(chosen.value)));
const hovered = ref<ActiveDay | null>(null);
const shown = computed(() => hovered.value ?? chosenDay.value);
const total = computed(() => entries.value.reduce((sum, day) => sum + (day.value ?? 0), 0));
const figure = computed(() => (shown.value ? (shown.value.value ?? 0) : total.value));
const caption = computed(() => {
  if (shown.value) return format.date(shown.value.date, 'date');
  return props.caption ?? '总步数';
});
const formatValue = (value: number) => (props.format ?? formatInteger)(value);
const title = computed(() => props.title ?? '最活跃的日子');

/* Months: the first to the last day, each a grid of weeks */
const monthKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}`;
const monthLabel = (date: Date) => (props.labels?.month ? props.labels.month(date.getFullYear(), date.getMonth()) : format.date(date, 'month'));
const months = computed(() => {
  const list: { key: string; label: string; cells: ({ date: Date; day: Entry | null } | null)[] }[] = [];
  const firstEntry = entries.value[0];
  const lastEntry = entries.value[entries.value.length - 1];
  if (!firstEntry || !lastEntry) return list;
  const cursor = new Date(firstEntry.date.getFullYear(), firstEntry.date.getMonth(), 1);
  const end = new Date(lastEntry.date.getFullYear(), lastEntry.date.getMonth(), 1);
  for (; cursor <= end; cursor.setMonth(cursor.getMonth() + 1)) {
    const lead = (cursor.getDay() - props.weekStartsOn + 7) % 7;
    const length = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const cells = Array.from({ length: lead + length }, (_, index) => {
      if (index < lead) return null;
      const date = new Date(cursor.getFullYear(), cursor.getMonth(), index - lead + 1);
      return { date, day: byKey.value.get(calendarDayKey(date)) ?? null };
    });
    list.push({ key: monthKey(cursor), label: monthLabel(cursor), cells });
  }
  return list;
});
/** The weekdays' initials, from Sunday. */
const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];
const weekdays = computed(() => Array.from({ length: 7 }, (_, index) => (props.labels?.weekday ? props.labels.weekday(index) : WEEKDAYS[index]!)));

/* The miniatures: three thin rings, drawn from twelve o'clock */
const RING_RADII = [11, 7.6, 4.2];
const ringColor = (index: number) => chartColor(undefined, index);
const miniature = (progress: number[], index: number) => {
  const radius = RING_RADII[index] ?? 2;
  return clamp(progress[index] ?? 0, 0, 1) > 0 ? arcPath(13, 13, radius, 0, clamp(progress[index] ?? 0, 0, 1) * 360) : '';
};
const isFuture = (date: Date) => date.getTime() > today.value.getTime();

/* Scrolling: the pill follows the month in view, and steps a month either way. Offsets are from the scroller, which is its blocks' offset parent. */
const scroller = ref<HTMLElement | null>(null);
const inView = ref(months.value[0]?.key ?? '');
const onScroll = () => {
  const element = scroller.value;
  if (!element) return;
  const line = element.scrollTop + element.clientHeight * 0.3;
  let current = months.value[0];
  for (const month of months.value) {
    const block = element.querySelector<HTMLElement>(`[data-month="${month.key}"]`);
    if (block && block.offsetTop <= line) current = month;
  }
  if (current) inView.value = current.key;
};
const scrollToMonth = (key: string) => {
  const element = scroller.value;
  const block = element?.querySelector<HTMLElement>(`[data-month="${key}"]`);
  if (!element || !block) return;
  element.scrollTo({ top: block.offsetTop, behavior: 'smooth' });
};
const stepMonth = (by: number) => {
  const index = months.value.findIndex((month) => month.key === inView.value);
  const next = months.value[index + by];
  if (next) scrollToMonth(next.key);
};
const viewIndex = computed(() => months.value.findIndex((month) => month.key === inView.value));
const viewLabel = computed(() => months.value[viewIndex.value]?.label ?? '');
/** Bring a day into the middle of the view. */
const reveal = async (key: string) => {
  await nextTick();
  const element = scroller.value;
  const cell = element?.querySelector<HTMLElement>(`[data-day="${key}"]`);
  if (!element || !cell) return;
  element.scrollTo({ top: cell.offsetTop - element.clientHeight / 2 + cell.clientHeight / 2 });
  onScroll();
};
onMounted(() => {
  if (chosen.value) reveal(chosen.value);
  else onScroll();
});
watch(
  () => chosen.value,
  (key) => {
    if (key) reveal(key);
  },
);
const choose = (day: Entry) => {
  chosen.value = day.key;
};
</script>

<template>
  <MeiChartCardShell
    :title="title"
    :value="figure"
    :format="formatValue"
    :caption="caption"
    :aria-label="props.ariaLabel ?? title"
    :labels="props.labels"
  >
    <template #control>
      <div class="flex h-9 shrink-0 items-center overflow-hidden rounded-xl border border-border-button-default bg-foreground-full shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
        <button
          type="button"
          class="flex size-8 shrink-0 cursor-pointer items-center justify-center text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
          :aria-label="props.labels?.previousMonth ?? '上个月'"
          :disabled="viewIndex <= 0"
          @click="stepMonth(-1)"
        >
          <RiArrowLeftSLine class="size-4" aria-hidden="true" />
        </button>
        <span class="min-w-[72px] text-center text-body-medium whitespace-nowrap text-text-primary">{{ viewLabel }}</span>
        <button
          type="button"
          class="flex size-8 shrink-0 cursor-pointer items-center justify-center text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
          :aria-label="props.labels?.nextMonth ?? '下个月'"
          :disabled="viewIndex >= months.length - 1"
          @click="stepMonth(1)"
        >
          <RiArrowRightSLine class="size-4" aria-hidden="true" />
        </button>
      </div>
    </template>

    <div
      ref="scroller"
      class="mei-agent-creator-scroll relative flex flex-col gap-3 overflow-y-auto"
      :style="{ height: `${props.height}px` }"
      @scroll.passive="onScroll"
    >
      <div v-for="month in months" :key="month.key" :data-month="month.key" class="rounded-2xl bg-foreground-full p-4">
        <p class="text-title-2-medium text-text-primary">{{ month.label }}</p>
        <div class="mt-3 grid grid-cols-7 gap-y-3 text-center">
          <span v-for="(weekday, index) in weekdays" :key="index" class="text-[12px] text-foreground-icon-tertiary">{{ weekday }}</span>
          <template v-for="(cell, index) in month.cells" :key="index">
            <span v-if="cell === null" />
            <button
              v-else
              :data-day="cell.day ? calendarDayKey(cell.date) : undefined"
              type="button"
              class="flex h-[58px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl outline-none transition-[box-shadow,opacity] duration-150 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              :class="[
                cell.day && chosenDay?.key === calendarDayKey(cell.date) && 'shadow-[0_0_0_2px_var(--mei-color-chart-cursor)]',
                isFuture(cell.date) && 'opacity-35',
                !cell.day && !isFuture(cell.date) && 'opacity-50',
              ]"
              :aria-pressed="cell.day ? chosenDay?.key === calendarDayKey(cell.date) : undefined"
              :aria-label="`${format.date(cell.date, 'date')}${cell.day ? ` · ${formatValue(cell.day.value ?? 0)}` : ''}`"
              :disabled="!cell.day"
              @click="cell.day && choose(cell.day)"
              @mouseenter="cell.day && emit('hover', cell.day)"
              @mouseleave="emit('hover', null)"
            >
              <span class="text-[13px]/4 font-medium tabular-nums" :class="sameDay(cell.date, today) ? 'text-accent-600 dark:text-accent-400' : 'text-foreground-icon-secondary'">{{ cell.date.getDate() }}</span>
              <svg v-if="cell.day" viewBox="0 0 26 26" class="size-[26px] overflow-visible" aria-hidden="true">
                <g v-for="(radius, ring) in RING_RADII" :key="ring">
                  <circle cx="13" cy="13" :r="radius" fill="none" :stroke="trackColor(ringColor(ring))" stroke-width="2" />
                  <path v-if="miniature(cell.day.rings, ring)" :d="miniature(cell.day.rings, ring)" fill="none" :stroke="ringColor(ring)" stroke-width="2" stroke-linecap="round" />
                </g>
              </svg>
              <span v-else class="size-[26px]" />
            </button>
          </template>
        </div>
      </div>
    </div>
  </MeiChartCardShell>
</template>
