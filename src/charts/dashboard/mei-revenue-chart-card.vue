<script lang="ts">
/**
 * Ported from BoardUI `components/application/dashboard/revenue-chart-card.tsx` (MIT).
 *
 * Revenue Chart Card: a year of monthly revenue drawn against the year before.
 *
 * The current year is the filled area and solid line, last year the dashed
 * line behind it, so the gap between them is the story. Hovering a month
 * swaps the headline for that month's figure and shows what it was a year
 * earlier. The frame, the count-up headline and the delta chip follow the
 * stat cards and the other chart cards, so it sits in any dashboard row.
 *
 *   <MeiRevenueChartCard />
 *   <MeiRevenueChartCard :data="points" title="收入" class="max-w-[560px]" />
 *
 * Upstream draws it with Recharts; here it is plain SVG with the same layout
 * (a 44px axis, a 30px month row, monotone curves, a 450ms entrance).
 */
import { formatMonth } from '@/foundations/format';

export type RevenuePoint = {
  /** Short month label on the axis. */
  label: string;
  /** Revenue this year, in the card's currency. */
  current: number;
  /** Revenue for the same month a year earlier. */
  previous: number;
};

/** Twelve months that add up to the stat cards' total revenue. */
export const REVENUE_DATA: RevenuePoint[] = [
  { label: formatMonth(1), current: 9840, previous: 8210 },
  { label: formatMonth(2), current: 10120, previous: 8460 },
  { label: formatMonth(3), current: 11380, previous: 9950 },
  { label: formatMonth(4), current: 10960, previous: 10240 },
  { label: formatMonth(5), current: 12210, previous: 10880 },
  { label: formatMonth(6), current: 12740, previous: 11020 },
  { label: formatMonth(7), current: 13980, previous: 11760 },
  { label: formatMonth(8), current: 13120, previous: 12030 },
  { label: formatMonth(9), current: 14210, previous: 12190 },
  { label: formatMonth(10), current: 14690, previous: 12480 },
  { label: formatMonth(11), current: 14360, previous: 12160 },
  { label: formatMonth(12), current: 14703.92, previous: 11924 },
];

export interface RevenueChartCardProps {
  /** Twelve points, one per month; defaults to the demo year. */
  data?: RevenuePoint[];
  /** Headline label when no month is hovered. Default "收入". */
  title?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs, useId } from 'vue';
import { useElementSize } from '@vueuse/core';
import MeiChip from '@/base/badges/mei-chip.vue';
import { useFormat } from '@/foundations/format';
import { useCountUp } from '@/hooks/use-count-up';
import { cx } from '@/utils/cx';
import { bandScale, describeDelta, fullMonth, monotonePath, niceTicks } from './chart-math';

defineOptions({ name: 'MeiRevenueChartCard', inheritAttrs: false });

const props = withDefaults(defineProps<RevenueChartCardProps>(), { data: () => REVENUE_DATA, title: '收入' });
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const format = useFormat();

const activeIndex = ref<number | null>(null);
const gradientId = useId();

const totalCurrent = computed(() => props.data.reduce((sum, point) => sum + point.current, 0));
const totalPrevious = computed(() => props.data.reduce((sum, point) => sum + point.previous, 0));
const point = computed(() => (activeIndex.value !== null && activeIndex.value < props.data.length ? props.data[activeIndex.value]! : null));

const headlineValue = computed(() => (point.value ? point.value.current : totalCurrent.value));
const comparison = computed(() => (point.value ? point.value.previous : totalPrevious.value));
const delta = computed(() => describeDelta(headlineValue.value, comparison.value));
const label = computed(() => {
  if (!point.value) return props.title;
  return fullMonth(point.value.label) ?? point.value.label;
});
const display = useCountUp(() => Math.round(headlineValue.value));

/* Amounts whole, as the headline has always written them */
const formatMoney = (value: number) => format.currency(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 });

/* Geometry, as Recharts lays it out */
const plotRef = ref<HTMLElement | null>(null);
const { width, height } = useElementSize(plotRef);
const Y_AXIS_WIDTH = 44;
const X_AXIS_HEIGHT = 30;
const MARGIN_TOP = 4;
const MARGIN_RIGHT = 6;

const yMax = computed(() => Math.max(...props.data.map((d) => Math.max(d.current, d.previous))) * 1.1);
const plot = computed(() => {
  const left = Y_AXIS_WIDTH;
  const right = Math.max(left, width.value - MARGIN_RIGHT);
  const top = MARGIN_TOP;
  const bottom = Math.max(top + 1, height.value - X_AXIS_HEIGHT);
  const scale = bandScale(right - left, props.data.length, 0, 0, 1);
  const y = (value: number) => bottom - (value / yMax.value) * (bottom - top);
  const current = props.data.map((entry, index) => ({ x: left + scale.center(index), y: y(entry.current) }));
  const previous = props.data.map((entry, index) => ({ x: left + scale.center(index), y: y(entry.previous) }));
  return { left, right, top, bottom, y, scale, current, previous };
});
const currentPath = computed(() => monotonePath(plot.value.current));
const previousPath = computed(() => monotonePath(plot.value.previous));
const areaPath = computed(() => {
  const points = plot.value.current;
  if (points.length === 0) return '';
  const { bottom } = plot.value;
  return `${monotonePath(points)} L ${points[points.length - 1]!.x} ${bottom} L ${points[0]!.x} ${bottom} Z`;
});
// A dash as long as the line lets it draw itself in (the straight-line length is an upper bound)
const polylineLength = (points: { x: number; y: number }[]) =>
  points.reduce((sum, p, index) => (index === 0 ? sum : sum + Math.hypot(p.x - points[index - 1]!.x, p.y - points[index - 1]!.y)), 0);
const ticks = computed(() => niceTicks(yMax.value, 4));

/* Entrance: lines draw in and the area fades in over 450ms */
const ready = ref(false);
requestAnimationFrame(() => requestAnimationFrame(() => (ready.value = true)));
const drawStyle = (length: number) => ({
  strokeDasharray: `${length}`,
  strokeDashoffset: ready.value ? 0 : length,
});
const lineTransition = 'transition: stroke-dashoffset 0.45s ease-out';

const onMove = (event: MouseEvent) => {
  const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const x = event.clientX - box.left;
  const { left, right, scale } = plot.value;
  const index = Math.floor((x - left) / scale.band);
  activeIndex.value = x >= left && x <= right && index >= 0 && index < props.data.length ? index : null;
};
</script>

<template>
  <section v-bind="restAttrs" :class="cx('flex h-[344px] min-w-0 flex-1 flex-col gap-6 rounded-2xl bg-background-secondary-default px-4 pt-4 pb-3', attrs.class as string | undefined)">
    <!-- Header: label over the count-up figure and its delta; legend on the right -->
    <div class="flex w-full flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="flex min-w-0 flex-col gap-0.5">
        <p class="w-full text-body-medium text-text-secondary">{{ label }}</p>
        <div class="flex w-full items-center gap-2">
          <p :key="activeIndex ?? 'total'" class="animate-number-fade text-title-1-medium whitespace-nowrap text-text-primary tabular-nums">
            {{ formatMoney(display) }}
          </p>
          <MeiChip variant="bold" :color="delta.color">{{ delta.label }}</MeiChip>
        </div>
        <p class="text-body-2-medium text-text-tertiary tabular-nums">{{ point ? '去年同期' : '去年' }} {{ formatMoney(comparison) }}</p>
      </div>
      <dl class="flex shrink-0 items-center gap-4 text-body-2-medium text-text-secondary">
        <div class="flex items-center gap-1.5">
          <span class="size-2 rounded-full bg-chart-2-active" aria-hidden="true" />
          <dt>今年</dt>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="size-2 rounded-full bg-chart-neutral" aria-hidden="true" />
          <dt>去年</dt>
        </div>
      </dl>
    </div>

    <!-- Chart -->
    <div ref="plotRef" class="min-h-0 w-full flex-1" @mousemove="onMove" @mouseleave="activeIndex = null">
      <svg :width="width" :height="height" class="block overflow-visible" role="img" aria-label="月度收入">
        <defs>
          <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--mei-color-chart-2)" stop-opacity="0.35" />
            <stop offset="100%" stop-color="var(--mei-color-chart-2)" stop-opacity="0" />
          </linearGradient>
        </defs>
        <!-- y axis labels -->
        <text
          v-for="tick in ticks"
          :key="tick"
          :x="plot.left - 6"
          :y="plot.y(tick)"
          text-anchor="end"
          dominant-baseline="middle"
          class="fill-text-tertiary text-[12px]"
        >
          {{ format.currency(tick, { notation: 'compact', maximumFractionDigits: 1 }) }}
        </text>
        <!-- x axis labels -->
        <text
          v-for="(entry, index) in props.data"
          :key="entry.label"
          :x="plot.scale.center(index) + plot.left"
          :y="plot.bottom + 12"
          text-anchor="middle"
          dominant-baseline="hanging"
          class="fill-text-tertiary text-[13px]"
        >
          {{ entry.label }}
        </text>
        <!-- the hovered month's cursor -->
        <line
          v-if="point"
          :x1="plot.scale.center(activeIndex!) + plot.left"
          :x2="plot.scale.center(activeIndex!) + plot.left"
          :y1="plot.top"
          :y2="plot.bottom"
          stroke="var(--mei-color-chart-cursor)"
          :stroke-width="1"
          stroke-dasharray="4 4"
        />
        <!-- the area fades in -->
        <path :d="areaPath" :fill="`url(#${gradientId})`" :style="{ opacity: ready ? 1 : 0, transition: 'opacity 0.45s ease-out' }" />
        <!-- last year, dashed behind -->
        <path
          :d="previousPath"
          fill="none"
          stroke="var(--mei-color-chart-neutral)"
          stroke-width="2"
          stroke-dasharray="5 5"
          :style="{ opacity: ready ? 1 : 0, transition: 'opacity 0.45s ease-out' }"
        />
        <!-- this year -->
        <path
          :d="currentPath"
          fill="none"
          stroke="var(--mei-color-chart-2-active)"
          stroke-width="2.5"
          stroke-linecap="round"
          :style="{ ...drawStyle(polylineLength(plot.current)), transition: lineTransition }"
        />
        <!-- the active month's marker on the current-year line -->
        <g v-if="point && plot.current[activeIndex!]">
          <circle :cx="plot.current[activeIndex!]!.x" :cy="plot.current[activeIndex!]!.y" :r="7" fill="var(--mei-color-chart-2-active)" opacity="0.25" />
          <circle
            :cx="plot.current[activeIndex!]!.x"
            :cy="plot.current[activeIndex!]!.y"
            :r="4"
            fill="var(--mei-color-chart-2-active)"
            stroke="var(--mei-color-background-secondary-default)"
            stroke-width="2"
          />
        </g>
      </svg>
    </div>
  </section>
</template>
