<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's LineChartCard.
 *
 * One series over time: a line on a soft area of its own colour, a dashed
 * cursor and a pulsing point on the hovered category, whose value takes the
 * figure until the pointer leaves. With `ranges` the card has a period
 * control; each range brings its own data and delta. `axis="ends"` leaves
 * only the first and the last label under the line, which suits a run of days.
 *
 *   const ranges = [
 *     { id: "week", label: "每周", data: week, delta: 0.094 },
 *     { id: "month", label: "每月", data: month, delta: -0.021 },
 *   ];
 *   <MeiLineChartCard title="收入" :ranges="ranges" :format="(n) => `¥${formatInteger(n)}`" />
 *   <MeiLineChartCard :data="points" shape="sharp" range="今年" />
 *   <MeiLineChartCard title="Token 用量" :data="days" shape="sharp" axis="ends" end-label="今天" :delta="0.094" />
 *
 * Drawn as plain SVG; it measures its own box.
 */
import { formatMonth } from '@/foundations/format';
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export interface LineChartPoint {
  label: string;
  value: number;
}

export interface LineChartRange extends ChartRange {
  data: LineChartPoint[];
  /** The chip beside the figure. */
  delta?: number;
  /** The resting figure when it is not the total. */
  headline?: number;
}

export interface LineChartCardProps {
  data?: LineChartPoint[];
  /** The line's colour; default the palette's first. */
  color?: ChartColor;
  /** `curve` (default): a line that bends without overshooting; `sharp`: straight segments. */
  shape?: 'curve' | 'sharp';
  title?: string;
  /** The resting figure when it is not the total. */
  headline?: number;
  delta?: number;
  /** A note beside the figure while nothing is hovered. */
  caption?: string;
  format?: (value: number) => string;
  range?: string;
  ranges?: LineChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `segmented`. */
  control?: ChartRangeControl;
  /** `ticks` (default): a value axis and the categories; `ends`: the first and the last label only, the line from edge to edge. */
  axis?: 'ticks' | 'ends';
  /** What the last label says with `axis="ends"`: "今天". Default the last category. */
  endLabel?: string;
  /** The plot's least height. Default 220. */
  height?: number;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}

/** Three periods of demo figures: a week, a year by month, six years. */
export const LINE_CHART_RANGES: LineChartRange[] = [
  {
    id: 'week',
    label: '每周',
    delta: 0.064,
    data: [
      { label: '周一', value: 1840 },
      { label: '周二', value: 2260 },
      { label: '周三', value: 3120 },
      { label: '周四', value: 2740 },
      { label: '周五', value: 3980 },
      { label: '周六', value: 2640 },
      { label: '周日', value: 4160 },
    ],
  },
  {
    id: 'month',
    label: '每月',
    delta: 0.094,
    data: [
      { label: formatMonth(1), value: 1240 },
      { label: formatMonth(2), value: 1860 },
      { label: formatMonth(3), value: 2520 },
      { label: formatMonth(4), value: 2110 },
      { label: formatMonth(5), value: 2260 },
      { label: formatMonth(6), value: 1740 },
      { label: formatMonth(7), value: 1980 },
      { label: formatMonth(8), value: 3140 },
      { label: formatMonth(9), value: 3580 },
      { label: formatMonth(10), value: 2610 },
      { label: formatMonth(11), value: 2340 },
      { label: formatMonth(12), value: 4120 },
    ],
  },
  {
    id: 'year',
    label: '每年',
    delta: 0.182,
    data: [
      { label: '2021', value: 38200 },
      { label: '2022', value: 44600 },
      { label: '2023', value: 41900 },
      { label: '2024', value: 52300 },
      { label: '2025', value: 61100 },
      { label: '2026', value: 74800 },
    ],
  },
];
</script>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { bandScale } from '@/charts/dashboard/chart-math';
import { areaUnder, bandIndex, ceiling, linePath, offsetIn, polylineLength, thinOut, type Point } from '@/charts/shared/chart-geometry';
import { chartColor, formatCompact, formatInteger } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import MeiChartPlotAxes from '@/charts/shared/mei-chart-plot-axes.vue';
import { ticksCovering, usePlotBox } from '@/charts/shared/use-cartesian-plot';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiLineChartCard' });

const props = withDefaults(defineProps<LineChartCardProps>(), {
  data: () => [],
  color: undefined,
  shape: 'curve',
  title: undefined,
  headline: undefined,
  delta: undefined,
  caption: undefined,
  format: undefined,
  range: undefined,
  // Without data or ranges of its own, the card shows its demo periods
  ranges: undefined,
  defaultRange: 'month',
  control: 'segmented',
  axis: 'ticks',
  endLabel: undefined,
  height: 220,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  /** The pointer came onto a point, or left them all. */
  hover: [index: number | null];
}>();

/** A label's width in Latin characters: a CJK character is about two. */
const labelUnits = (label: string) => [...label].reduce((width, char) => width + (char.codePointAt(0)! > 0x2e7f ? 2 : 1), 0);

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.data.length ? undefined : LINE_CHART_RANGES));
const range = computed(() => period.current.value);
const points = computed<LineChartPoint[]>(() => range.value?.data ?? props.data);
const total = computed(() => points.value.reduce((sum, point) => sum + point.value, 0));

/* What the figure says: the hovered point while there is one, the total otherwise */
const hovered = ref<number | null>(null);
const active = computed(() => (hovered.value !== null ? points.value[hovered.value] : undefined));
const figure = computed(() => (active.value ? active.value.value : (range.value?.headline ?? props.headline ?? total.value)));
const caption = computed(() => (active.value ? active.value.label : props.caption));

/* The plot: a category per point, round ticks up the side; with `ends`, the points run from edge to edge and there is no axis */
const stroke = computed(() => chartColor(props.color));
const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
const ends = computed(() => props.axis === 'ends');
const plotRef = ref<HTMLElement | null>(null);
const { width, height, frame } = usePlotBox(plotRef, () => (ends.value ? { left: 0, right: 0, top: 0, bottom: 0 } : undefined));
const geometry = computed(() => {
  const span = frame.value.right - frame.value.left;
  const scale = bandScale(span, points.value.length, 0, 0, 1);
  const ticks = ticksCovering(ceiling(points.value.map((point) => point.value)));
  const top = ticks[ticks.length - 1] || 1;
  const y = (value: number) => frame.value.bottom - (value / top) * (frame.value.bottom - frame.value.top);
  const step = points.value.length > 1 ? span / (points.value.length - 1) : span;
  const xAt = (index: number) => (ends.value ? frame.value.left + index * step : frame.value.left + scale.center(index));
  const line: Point[] = points.value.map((point, index) => ({ x: xAt(index), y: y(point.value) }));
  // The room a label needs: a longer one keeps more of its neighbours out
  const longest = Math.max(0, ...points.value.map((point) => labelUnits(point.label)));
  const room = Math.max(40, longest * 7 + 12);
  const labels = thinOut(
    points.value.map((point, index) => ({ label: point.label, x: frame.value.left + scale.center(index) })),
    span,
    room,
  );
  return { scale, step, ticks, y, line, labels };
});
const line = computed(() => linePath(geometry.value.line, props.shape));
const area = computed(() => areaUnder(geometry.value.line, frame.value.bottom, props.shape));
const length = computed(() => polylineLength(geometry.value.line));
const endLabels = computed(() => [points.value[0]?.label ?? '', props.endLabel ?? points.value[points.value.length - 1]?.label ?? '']);

const onMove = (event: MouseEvent) => {
  const at = offsetIn(event);
  let next: number | null = null;
  if (at && points.value.length) {
    // The nearest point: by band in a category plot, by distance with the points spread out
    next = ends.value
      ? Math.min(points.value.length - 1, Math.max(0, Math.round((at.x - frame.value.left) / geometry.value.step)))
      : bandIndex(at.x, frame.value.left, geometry.value.scale.band, points.value.length);
  }
  if (next === hovered.value) return;
  hovered.value = next;
  emit('hover', next);
};
const onLeave = () => {
  hovered.value = null;
  emit('hover', null);
};
</script>

<template>
  <MeiChartCardShell
    :title="props.title"
    :value="figure"
    :format="props.format ?? formatInteger"
    :delta="range?.delta ?? props.delta"
    :caption="caption"
    :range="period.pill.value"
    :ranges="period.options.value"
    :control="props.control"
    :aria-label="props.ariaLabel"
    :labels="props.labels"
    @update:range="period.select($event)"
    @range-change="(id) => emit('rangeChange', id)"
  >
    <div ref="plotRef" class="w-full flex-1" :style="{ minHeight: `${props.height}px` }" @mousemove="onMove" @mouseleave="onLeave">
      <svg :width="width" :height="height" class="block overflow-visible" role="img" :aria-label="props.ariaLabel ?? props.title">
        <defs>
          <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="stroke" stop-opacity="0.3" />
            <stop offset="100%" :stop-color="stroke" stop-opacity="0" />
          </linearGradient>
        </defs>

        <MeiChartPlotAxes v-if="!ends" :frame="frame" :ticks="geometry.ticks" :y="geometry.y" :format="formatCompact" :labels="geometry.labels" />

        <!-- Re-keyed with the range, so the line draws itself in again for new data -->
        <g v-if="points.length > 1" :key="range?.id ?? 'static'">
          <path :d="area" :fill="`url(#${gradientId})`" class="mei-chart-fade-in" />
          <path
            :d="line"
            fill="none"
            :stroke="stroke"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="mei-chart-draw"
            :style="{ '--mei-chart-length': length, strokeDasharray: length }"
          />
        </g>

        <g v-if="active && hovered !== null && geometry.line[hovered]">
          <line :x1="geometry.line[hovered]!.x" :x2="geometry.line[hovered]!.x" :y1="frame.top" :y2="frame.bottom" stroke="var(--mei-color-chart-cursor)" stroke-width="1" stroke-dasharray="4 4" />
          <circle :cx="geometry.line[hovered]!.x" :cy="geometry.line[hovered]!.y" :r="5" :fill="stroke" class="mei-chart-pulse" />
          <circle :cx="geometry.line[hovered]!.x" :cy="geometry.line[hovered]!.y" :r="5" :fill="stroke" stroke="var(--mei-color-background-secondary-default)" stroke-width="2.5" />
        </g>
      </svg>
    </div>
    <div v-if="ends && points.length" class="flex justify-between px-1.5 text-[12px] tracking-[0.2px] text-foreground-icon-tertiary">
      <p>{{ endLabels[0] }}</p>
      <p>{{ endLabels[1] }}</p>
    </div>
  </MeiChartCardShell>
</template>
