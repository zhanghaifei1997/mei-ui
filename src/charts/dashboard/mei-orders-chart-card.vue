<script lang="ts">
/**
 * Ported from BoardUI `components/application/dashboard/orders-chart-card.tsx` (MIT).
 *
 * Orders Chart Card: a year of monthly orders as bars, this year beside last
 * year for every month, so the comparison is read bar to bar rather than
 * against a line. The header is the same as the revenue chart's: a count-up
 * total with a delta chip, the year-earlier figure under it, and a legend.
 * Hovering a month swaps the headline for that month.
 *
 *   <MeiOrdersChartCard />
 *   <MeiOrdersChartCard :data="points" title="订单" class="max-w-[560px]" />
 *
 * Upstream draws it with Recharts; here it is plain SVG with the same layout
 * (a 40px axis, a 30px month row, 28% category gap, a 450ms entrance).
 */
import { formatMonth } from '@/foundations/format';

export type OrdersPoint = {
  /** Short month label on the axis. */
  label: string;
  /** Orders this year. */
  current: number;
  /** Orders in the same month a year earlier. */
  previous: number;
};

/** Twelve months that add up to the stat cards' total orders. */
export const ORDERS_DATA: OrdersPoint[] = [
  { label: formatMonth(1), current: 1680, previous: 1510 },
  { label: formatMonth(2), current: 1740, previous: 1480 },
  { label: formatMonth(3), current: 1920, previous: 1650 },
  { label: formatMonth(4), current: 1850, previous: 1620 },
  { label: formatMonth(5), current: 2040, previous: 1710 },
  { label: formatMonth(6), current: 2110, previous: 1760 },
  { label: formatMonth(7), current: 2290, previous: 1840 },
  { label: formatMonth(8), current: 2180, previous: 1890 },
  { label: formatMonth(9), current: 2320, previous: 1930 },
  { label: formatMonth(10), current: 2410, previous: 1970 },
  { label: formatMonth(11), current: 2280, previous: 1810 },
  { label: formatMonth(12), current: 2342, previous: 1798 },
];

export interface OrdersChartCardProps {
  /** Twelve points, one per month; defaults to the demo year. */
  data?: OrdersPoint[];
  /** Headline label when no month is hovered. Default "订单". */
  title?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import { useElementSize } from '@vueuse/core';
import MeiChip from '@/base/badges/mei-chip.vue';
import { useFormat } from '@/foundations/format';
import { useCountUp } from '@/hooks/use-count-up';
import { cx } from '@/utils/cx';
import { bandScale, describeDelta, fullMonth, niceTicks, roundedTopBar } from './chart-math';

defineOptions({ name: 'MeiOrdersChartCard', inheritAttrs: false });

const props = withDefaults(defineProps<OrdersChartCardProps>(), { data: () => ORDERS_DATA, title: '订单' });
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const format = useFormat();

const activeIndex = ref<number | null>(null);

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
const display = useCountUp(() => headlineValue.value);

/* Geometry, as Recharts lays it out */
const plotRef = ref<HTMLElement | null>(null);
const { width, height } = useElementSize(plotRef);
const Y_AXIS_WIDTH = 40;
const X_AXIS_HEIGHT = 30;
const MARGIN_TOP = 4;
const MARGIN_RIGHT = 6;
const BAR_GAP = 3;
const RADIUS = 4;

const yMax = computed(() => Math.max(...props.data.map((d) => Math.max(d.current, d.previous))) * 1.1);
const plot = computed(() => {
  const left = Y_AXIS_WIDTH;
  const right = Math.max(left, width.value - MARGIN_RIGHT);
  const top = MARGIN_TOP;
  const bottom = Math.max(top + 1, height.value - X_AXIS_HEIGHT);
  const scale = bandScale(right - left, props.data.length, 0.28, BAR_GAP, 2);
  const y = (value: number) => bottom - (value / yMax.value) * (bottom - top);
  const bars = props.data.flatMap((entry, index) => {
    const groupStart = left + scale.start(index);
    return [
      { key: 'previous', x: groupStart, y: y(entry.previous), height: bottom - y(entry.previous) },
      { key: 'current', x: groupStart + scale.barWidth + BAR_GAP, y: y(entry.current), height: bottom - y(entry.current) },
    ];
  });
  return { left, right, top, bottom, y, scale, bars };
});
const ticks = computed(() => niceTicks(yMax.value, 4));

/* Entrance: the bars grow up from the axis over 450ms */
const ready = ref(false);
requestAnimationFrame(() => requestAnimationFrame(() => (ready.value = true)));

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
            {{ format.number(display) }}
          </p>
          <MeiChip variant="bold" :color="delta.color">{{ delta.label }}</MeiChip>
        </div>
        <p class="text-body-2-medium text-text-tertiary tabular-nums">{{ point ? '去年同期' : '去年' }} {{ format.number(comparison) }}</p>
      </div>
      <dl class="flex shrink-0 items-center gap-4 text-body-2-medium text-text-secondary">
        <div class="flex items-center gap-1.5">
          <span class="size-2 rounded-full bg-chart-9-active" aria-hidden="true" />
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
      <svg :width="width" :height="height" class="block overflow-visible" role="img" aria-label="月度订单">
        <!-- the hovered month's band -->
        <rect
          v-if="point"
          :x="plot.left + plot.scale.band * activeIndex!"
          :y="plot.top"
          :width="plot.scale.band"
          :height="plot.bottom - plot.top"
          fill="var(--mei-color-chart-track)"
          opacity="0.5"
        />
        <!-- y axis labels -->
        <text v-for="tick in ticks" :key="tick" :x="plot.left - 6" :y="plot.y(tick)" text-anchor="end" dominant-baseline="middle" class="fill-text-tertiary text-[12px]">
          {{ format.number(tick, { notation: 'compact', maximumFractionDigits: 1 }) }}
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
        <!-- bars; the group scales up from the axis on entrance -->
        <g
          :style="{
            transform: ready ? 'scaleY(1)' : 'scaleY(0)',
            transformOrigin: `0 ${plot.bottom}px`,
            transformBox: 'view-box',
            transition: 'transform 0.45s ease-out',
          }"
        >
          <path
            v-for="bar in plot.bars"
            :key="bar.key + bar.x"
            :d="roundedTopBar(bar.x, bar.y, plot.scale.barWidth, bar.height, RADIUS)"
            :fill="bar.key === 'current' ? 'var(--mei-color-chart-9-active)' : 'var(--mei-color-chart-neutral)'"
          />
        </g>
      </svg>
    </div>
  </section>
</template>
