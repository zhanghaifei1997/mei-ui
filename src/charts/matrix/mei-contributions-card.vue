<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's ContributionsCard.
 *
 * A stretch of activity the way a code host draws it: a cell a day, weeks in
 * columns, in four steps of one accent (any of the palette's colours, so it
 * matches a dashboard). The figure is the total; four figures under it count
 * what the period adds up to; a row over the grid names the period and lets
 * it be changed. Hovering a cell swaps the figure to that day. `unit` makes a
 * cell stand for a week or a month instead, and each range brings its own.
 *
 * `embedded` draws it without its card, inside another surface — the activity
 * block of a profile card: the row of title and control, then the grid, no
 * tiles and no figure.
 *
 *   <MeiContributionsCard :data="counts" start="2025-11-30" color="chart-5" />
 *   <MeiContributionsCard title="今年的贡献" :tiles="false" />
 *   <MeiContributionsCard embedded title="活动" :total="false" :axis-labels="false" :ranges="periods" />
 *
 * `data` is one count a cell, oldest first; `start` is the first cell's date.
 */
import type { ChartColor, ChartRange, ChartTile } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

/** What one cell holds. Default a day. */
export type ContributionsUnit = 'day' | 'week' | 'month';

export interface ContributionsRange extends ChartRange {
  data: number[];
  start?: Date | string;
  unit?: ContributionsUnit;
  weekStartsOn?: number;
}

export interface ContributionsCardProps {
  /** A count a cell, oldest first. */
  data?: number[];
  /** The first cell's date. Default: a year of days back from today. */
  start?: Date | string;
  /** 0 Sunday (default) to 6 Saturday. */
  weekStartsOn?: number;
  unit?: ContributionsUnit;
  /** The accent of the four steps. Default the palette's purple. */
  color?: ChartColor;
  title?: string;
  /** The four figures under the headline: the total, the busiest day, the longest streak, the active days; or a list of your own. */
  tiles?: boolean | ChartTile[];
  /** The total is the figure (default). Off, the card has only its title and the grid, and a cell says its count in a tooltip. */
  total?: boolean;
  /** The month names over the grid and the weekday initials beside it. Default on; cells that are not days have only the month names. */
  axisLabels?: boolean;
  /** Without the card: a row of title and control, then the grid. No tiles. */
  embedded?: boolean;
  /** What the row over the grid is called when there are `ranges`. Default "活动". */
  gridLabel?: string;
  format?: (value: number) => string;
  range?: string;
  ranges?: ContributionsRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `links`. */
  control?: ChartRangeControl;
  ariaLabel?: string;
  labels?: ContributionsLabels;
}

export interface ContributionsLabels extends ChartCardShellLabels {
  total?: string;
  busiestDay?: string;
  longestStreak?: string;
  activeDays?: string;
  /** The unit after the streak: "24 天". */
  days?: string;
  /** Before a cell's date when a cell is a week. */
  weekOf?: string;
}

/**
 * A year of demo activity: quiet at weekends, swelling and ebbing with the
 * seasons, with a dry spell in late spring. A fixed wave a day, so it looks
 * the same every time.
 */
export const CONTRIBUTIONS_DATA: number[] = Array.from({ length: 371 }, (_, index) => {
  const week = Math.floor(index / 7);
  const weekday = index % 7;
  const weekend = weekday === 0 || weekday === 6 ? 0.25 : 1;
  const season = 0.55 + 0.45 * Math.sin((week / 53) * Math.PI * 2);
  const lull = week > 21 && week < 29 ? 0.2 : 1;
  const wave = Math.abs(Math.sin(index * 12.9898) * 43758.5453) % 1;
  return Math.round(weekend * season * lull * wave * 14);
});

/** `steps` cells of `unit` after (or, negative, before) `date`. A month keeps its day of month where it can. */
export function advanceContributionsDate(date: Date, unit: ContributionsUnit, steps: number): Date {
  const next = new Date(date);
  if (unit === 'month') next.setMonth(next.getMonth() + steps);
  else next.setDate(next.getDate() + steps * (unit === 'week' ? 7 : 1));
  return next;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { useFormat } from '@/foundations/format';
import { calendarDate, sameDay, startOfDay } from '@/blocks/calendar/calendar-model';
import { chartColor, formatInteger } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import MeiChartRangeControl from '@/charts/shared/mei-chart-range-control.vue';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiContributionsCard' });

const props = withDefaults(defineProps<ContributionsCardProps>(), {
  data: () => CONTRIBUTIONS_DATA,
  start: undefined,
  weekStartsOn: 0,
  unit: 'day',
  color: 'chart-5',
  title: undefined,
  tiles: true,
  total: true,
  axisLabels: true,
  embedded: false,
  gridLabel: undefined,
  format: undefined,
  range: undefined,
  ranges: undefined,
  defaultRange: undefined,
  control: 'links',
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  /** The pointer came onto a cell, or left them all. */
  hover: [index: number | null];
}>();
const format = useFormat();

/* The period: the chosen range's data, or the card's own */
const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
});
const range = computed(() => period.current.value);
const data = computed(() => range.value?.data ?? props.data);
const unit = computed(() => range.value?.unit ?? props.unit);
const weekStartsOn = computed(() => range.value?.weekStartsOn ?? props.weekStartsOn);

/* Where the data starts: its first day, pushed to the first `weekStartsOn`; the cells before it stay empty */
const today = startOfDay(new Date());
const first = computed(() => {
  const given = range.value?.start ?? props.start;
  if (given !== undefined) return startOfDay(calendarDate(given));
  return advanceContributionsDate(today, unit.value, -data.value.length);
});
const isDays = computed(() => unit.value === 'day');
const lead = computed(() => (isDays.value ? (first.value.getDay() - weekStartsOn.value + 7) % 7 : 0));
const columns = computed(() => Math.ceil((lead.value + data.value.length) / 7));
/** The date of the cell at grid place `position` (column by column: place = column × 7 + row). */
const dateAt = (position: number) => advanceContributionsDate(first.value, unit.value, position - lead.value);

/* Figures */
const total = computed(() => data.value.reduce((sum, value) => sum + value, 0));
const busiest = computed(() => Math.max(0, ...data.value));
const activeDays = computed(() => data.value.filter((value) => value > 0).length);
const streak = computed(() => {
  let best = 0;
  let run = 0;
  for (const value of data.value) {
    run = value > 0 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
});
const formatValue = (value: number) => (props.format ?? formatInteger)(value);

/* Hover: one cell; its count takes the figure */
const hovered = ref<number | null>(null);
const figure = computed(() => (hovered.value === null ? total.value : (data.value[hovered.value] ?? 0)));
const caption = computed(() => (hovered.value === null ? undefined : format.date(dateAt(hovered.value + lead.value), 'date')));
const onHover = (index: number | null) => {
  hovered.value = index;
  emit('hover', index);
};

/* The ramp: four steps of the accent over the track */
const accent = computed(() => chartColor(props.color));
const steps = computed(() => [0.24, 0.5, 0.76, 1].map((step) => `color-mix(in oklab, ${accent.value} ${Math.round(step * 100)}%, var(--mei-color-chart-track))`));
const levelOf = (value: number) => (value <= 0 ? 0 : Math.min(4, Math.ceil((value / (busiest.value || 1)) * 4)));
const fillOf = (level: number) => (level === 0 ? 'var(--mei-color-chart-track)' : steps.value[level - 1]!);
/** What a cell is called: its date, the week it starts, or the month. */
const placeOf = (date: Date) => {
  if (unit.value === 'week') return `${format.date(date, 'date')}当周`;
  if (unit.value === 'month') return `${date.getFullYear()}年${format.month(date.getMonth() + 1)}`;
  return format.date(date, 'date');
};

/* The grid: seven rows, as many columns as the data fills, sized to the card */
const GAP_RATIO = 0.3;
const MONTH_ROW = 18;
const showAxis = computed(() => props.axisLabels && isDays.value);
const plotRef = ref<HTMLElement | null>(null);
const { width } = useElementSize(plotRef);
const geometry = computed(() => {
  const cell = Math.max(3, Math.min(15, width.value / (columns.value * (1 + GAP_RATIO))));
  return { cell, pitch: cell * (1 + GAP_RATIO), height: (showAxis.value ? MONTH_ROW : 0) + 7 * cell * (1 + GAP_RATIO) };
});
const cells = computed(() =>
  data.value.map((value, index) => {
    const position = index + lead.value;
    const row = position % 7;
    const column = Math.floor(position / 7);
    const date = dateAt(position);
    return {
      value,
      level: levelOf(value),
      x: column * geometry.value.pitch,
      y: (showAxis.value ? MONTH_ROW : 0) + row * geometry.value.pitch,
      today: isDays.value && sameDay(date, today),
      dimmed: hovered.value !== null && hovered.value !== index,
      name: `${placeOf(date)}：${value}`,
    };
  }),
);
/** A month's name over the first column that starts in it; in a small grid every other one, so the names keep apart. */
const months = computed(() => {
  const marks: { label: string; key: string; x: number }[] = [];
  const every = geometry.value.cell < 9 ? 2 : 1;
  let seen = '';
  let shown = 0;
  for (let column = 0; column < columns.value; column += 1) {
    const date = dateAt(column * 7 + lead.value);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    if (key === seen) continue;
    seen = key;
    shown += 1;
    if (every > 1 && column > 0 && marks.length > 0 && shown % every !== 1) continue;
    marks.push({ label: format.month(date.getMonth() + 1), key, x: column * geometry.value.pitch });
  }
  return marks;
});
const ROWS = [0, 1, 2, 3, 4, 5, 6];
const ROW_LABELS = ['一', '二', '三', '四', '五', '六', '日'];

const tiles = computed<ChartTile[]>(() => {
  if (props.tiles === false || props.embedded) return [];
  if (Array.isArray(props.tiles)) return props.tiles;
  return [
    { label: props.labels?.total ?? '贡献次数', value: formatValue(total.value) },
    { label: props.labels?.busiestDay ?? '单日最多', value: formatValue(busiest.value) },
    { label: props.labels?.longestStreak ?? '最长连续', value: `${streak.value} 天` },
    { label: props.labels?.activeDays ?? '活跃天数', value: formatValue(activeDays.value) },
  ];
});
const title = computed(() => props.title ?? '今年的贡献');
const ariaLabel = computed(() => props.ariaLabel ?? title.value);
/** The row over the grid: its name on the left, the figure when the card is embedded, the control at the right (a lone pill when the period is only a label). */
const rowLabel = computed(() => (props.embedded ? title.value : (props.gridLabel ?? '活动')));
const showRow = computed(() => (props.embedded ? Boolean(title.value) || period.options.value.length > 0 : period.options.value.length > 0 || Boolean(props.range)));

/* Embedded, the card is a plain block; otherwise the shell frames it, and the period is chosen in the row over the grid */
const frame = computed(() =>
  props.embedded
    ? { class: 'flex min-w-0 flex-col gap-3', role: 'group', 'aria-label': ariaLabel.value }
    : {
        title: title.value,
        value: props.total ? figure.value : undefined,
        format: formatValue,
        caption: props.total ? caption.value : undefined,
        control: 'none' as const,
        ariaLabel: ariaLabel.value,
      },
);
</script>

<template>
  <component :is="props.embedded ? 'div' : MeiChartCardShell" v-bind="frame">
    <div class="flex min-w-0 flex-col gap-2">
      <!-- What the period adds up to: a figure over its name -->
      <div v-if="tiles.length" class="grid grid-cols-2 gap-2 sm:flex">
        <div v-for="tile in tiles" :key="tile.label" class="flex min-w-0 flex-col rounded-[10px] bg-background-primary-hover px-2.5 py-2.5 sm:flex-1">
          <p class="truncate text-body-medium text-text-primary tabular-nums">{{ tile.value }}</p>
          <p class="truncate text-body-2-medium text-foreground-icon-secondary">{{ tile.label }}</p>
        </div>
      </div>

      <div class="flex min-w-0 flex-col gap-1">
        <div v-if="showRow" class="flex items-center justify-between gap-3 pt-1.5 pl-0.5">
          <p class="text-body-2-medium text-foreground-icon-secondary">{{ rowLabel }}</p>
          <div class="flex items-center gap-2">
            <template v-if="props.embedded && props.total">
              <p :key="figure" class="animate-number-fade text-body-medium text-text-primary tabular-nums">{{ formatValue(figure) }}</p>
              <span v-if="caption" class="text-body-2-medium text-text-tertiary">{{ caption }}</span>
            </template>
            <MeiChartRangeControl
              :options="period.options.value"
              :selected="period.selected.value"
              :control="props.control"
              :label="props.range"
              :labels="props.labels"
              @select="period.select"
            />
          </div>
        </div>

        <div ref="plotRef" class="w-full">
          <svg :width="width" :height="geometry.height" class="block overflow-visible" role="img" :aria-label="ariaLabel">
            <template v-if="props.axisLabels">
              <text v-for="mark in months" :key="`${mark.key}-${mark.x}`" :x="mark.x + geometry.cell" :y="12" class="fill-foreground-icon-tertiary text-[12px]">{{ mark.label }}</text>
              <!-- Every other weekday's initial, so the seven rows can be told apart -->
              <text v-for="row in ROWS.filter((value) => value % 2 === 0)" :key="row" x="0" :y="MONTH_ROW + row * geometry.pitch + geometry.cell / 2" dominant-baseline="central" class="fill-foreground-icon-tertiary text-[12px]">
                {{ ROW_LABELS[(row + weekStartsOn) % 7] }}
              </text>
            </template>
            <!-- Re-keyed with the period, so the cells settle in again for new data -->
            <g :key="range?.id ?? 'static'">
              <rect
                v-for="(cell, index) in cells"
                :key="index"
                :x="cell.x"
                :y="cell.y"
                :width="geometry.cell"
                :height="geometry.cell"
                rx="2.5"
                class="mei-chart-mark"
                :class="cell.dimmed && 'mei-chart-dimmed'"
                :fill="fillOf(cell.level)"
                :stroke="cell.today ? 'var(--mei-color-foreground-icon-secondary)' : 'none'"
                :stroke-width="cell.today ? 1 : 0"
                :aria-label="cell.name"
                :title="props.total ? undefined : cell.name"
                @mouseenter="onHover(index)"
                @mouseleave="onHover(null)"
              />
            </g>
          </svg>
        </div>
      </div>
    </div>
  </component>
</template>
