<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The grid and the axis labels of a Cartesian chart: dashed lines with their
 * values on the left, optionally a second axis on the right with a scale of
 * its own, and the category labels under the plot.
 *
 * Internal: the chart cards draw their marks over it.
 */
export interface ChartPlotAxesProps {
  frame: { left: number; right: number; top: number; bottom: number };
  /** The horizontal grid lines' values. */
  ticks: number[];
  y: (value: number) => number;
  format?: (value: number) => string;
  /** A second axis on the right. */
  rightTicks?: number[];
  rightY?: (value: number) => number;
  formatRight?: (value: number) => string;
  /** Category labels under the plot. */
  labels?: { label: string; x: number }[];
  /** A numeric x axis: vertical grid lines with their values. */
  xTicks?: number[];
  x?: (value: number) => number;
  formatX?: (value: number) => string;
  /** Draw the dashed lines; off leaves the labels alone. Default on. */
  grid?: boolean;
}
</script>

<script setup lang="ts">
defineOptions({ name: 'MeiChartPlotAxes' });

withDefaults(defineProps<ChartPlotAxesProps>(), {
  format: undefined,
  rightTicks: undefined,
  rightY: undefined,
  formatRight: undefined,
  labels: undefined,
  xTicks: undefined,
  x: undefined,
  formatX: undefined,
  grid: true,
});

const CURSOR = 'var(--mei-color-chart-cursor)';
const LABEL = 'fill-foreground-icon-tertiary text-[13px]';
</script>

<template>
  <g class="mei-chart-axes">
    <g v-for="tick in xTicks" :key="`x-${tick}`">
      <line v-if="x && grid" :x1="x(tick)" :x2="x(tick)" :y1="frame.top" :y2="frame.bottom" :stroke="CURSOR" stroke-width="1" stroke-dasharray="2 5" opacity="0.7" />
      <text v-if="x && formatX" :x="x(tick)" :y="frame.bottom + 14" text-anchor="middle" dominant-baseline="hanging" :class="LABEL">{{ formatX(tick) }}</text>
    </g>

    <g v-for="tick in ticks" :key="`y-${tick}`">
      <text :x="frame.left - 8" :y="y(tick)" text-anchor="end" dominant-baseline="middle" :class="LABEL">{{ format?.(tick) ?? tick }}</text>
      <line v-if="grid" :x1="frame.left" :x2="frame.right" :y1="y(tick)" :y2="y(tick)" :stroke="CURSOR" stroke-width="1" stroke-dasharray="2 5" opacity="0.7" />
    </g>

    <template v-if="rightTicks && rightY">
      <text v-for="tick in rightTicks" :key="`r-${tick}`" :x="frame.right + 8" :y="rightY(tick)" text-anchor="start" dominant-baseline="middle" :class="LABEL">
        {{ formatRight?.(tick) ?? tick }}
      </text>
    </template>

    <text v-for="entry in labels" :key="entry.label" :x="entry.x" :y="frame.bottom + 14" text-anchor="middle" dominant-baseline="hanging" :class="LABEL">{{ entry.label }}</text>
  </g>
</template>
