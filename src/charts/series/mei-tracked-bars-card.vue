<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * Bars that fill a track: each category has a full-height column behind it,
 * and its value climbs from the bottom. Hovering a category draws an outline
 * round its column and swaps the figure. A `goal` is a dashed line to reach.
 * `variant="bare"` drops the tracks — a day with nothing is a stub at the
 * foot — and `axis="ends"` leaves only the first and the last label, which
 * suits a run of days.
 *
 * Internal: MeiEarningsChartCard and MeiStepsChartCard set the defaults and
 * hand over to it.
 */
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export interface TrackedBarsPoint {
  label: string;
  value: number;
}

export interface TrackedBarsRange extends ChartRange {
  data: TrackedBarsPoint[];
  delta?: number;
  headline?: number;
}

export interface TrackedBarsCardProps {
  data?: TrackedBarsPoint[];
  color?: ChartColor;
  /** A figure to reach, drawn as a dashed line. */
  goal?: number;
  /** What the line is called. Default "目标". */
  goalLabel?: string;
  title?: string;
  headline?: number;
  delta?: number;
  caption?: string;
  format?: (value: number) => string;
  range?: string;
  ranges?: TrackedBarsRange[];
  defaultRange?: string;
  control?: ChartRangeControl;
  /** `tracked` (default): a track behind every bar; `bare`: bars on the card, a stub for nothing. */
  variant?: 'tracked' | 'bare';
  /** `ticks` (default): a value axis and every category; `ends`: the first and the last label only. */
  axis?: 'ticks' | 'ends';
  /** What the last label says with `axis="ends"`: "今天". Default the last category. */
  endLabel?: string;
  /** A bar's share of its band. Default 0.58. */
  barRatio?: number;
  /** The plot's least height. Default 260. */
  height?: number;
  /** The wrapper's demo periods, for a card given no data. */
  demoRanges?: TrackedBarsRange[];
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { bandScale } from '@/charts/dashboard/chart-math';
import { bandIndex, ceiling, offsetIn, rectPath, thinOut } from '@/charts/shared/chart-geometry';
import { chartColor, formatCompact, formatInteger } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import MeiChartPlotAxes from '@/charts/shared/mei-chart-plot-axes.vue';
import { ticksCovering, usePlotBox } from '@/charts/shared/use-cartesian-plot';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiTrackedBarsCard' });

const props = withDefaults(defineProps<TrackedBarsCardProps>(), {
  data: () => [],
  color: undefined,
  goal: undefined,
  goalLabel: undefined,
  title: undefined,
  headline: undefined,
  delta: undefined,
  caption: undefined,
  format: undefined,
  range: undefined,
  ranges: undefined,
  defaultRange: undefined,
  control: 'segmented',
  variant: 'tracked',
  axis: 'ticks',
  endLabel: undefined,
  barRatio: 0.58,
  height: 260,
  demoRanges: undefined,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  hover: [index: number | null];
}>();

/** A label's width in Latin characters: a CJK character is about two. */
const labelUnits = (label: string) => [...label].reduce((width, char) => width + (char.codePointAt(0)! > 0x2e7f ? 2 : 1), 0);

/** The wrapper's demo periods, shown while the host passes no data or ranges. */
const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.data.length ? undefined : props.demoRanges));
const range = computed(() => period.current.value);
const points = computed<TrackedBarsPoint[]>(() => range.value?.data ?? props.data);
const total = computed(() => points.value.reduce((sum, point) => sum + point.value, 0));

const hovered = ref<number | null>(null);
const active = computed(() => (hovered.value !== null ? points.value[hovered.value] : undefined));
const figure = computed(() => (active.value ? active.value.value : (range.value?.headline ?? props.headline ?? total.value)));
const caption = computed(() => (active.value ? active.value.label : props.caption));

/* The plot: a column per category, its track as tall as the scale */
const fill = computed(() => chartColor(props.color));
const bare = computed(() => props.variant === 'bare');
const ends = computed(() => props.axis === 'ends');
const plotRef = ref<HTMLElement | null>(null);
// With only the two end labels there is no axis to make room for
const { width, height, frame } = usePlotBox(plotRef, () => (ends.value ? { left: 0, right: 0, top: 0, bottom: 0 } : { top: 12 }));
const geometry = computed(() => {
  const scale = bandScale(frame.value.right - frame.value.left, points.value.length, 1 - props.barRatio, 0, 1);
  const values = points.value.map((point) => point.value);
  if (props.goal !== undefined) values.push(props.goal);
  const ticks = ticksCovering(ceiling(values, 0.04));
  const top = ticks[ticks.length - 1] || 1;
  const y = (value: number) => frame.value.bottom - (value / top) * (frame.value.bottom - frame.value.top);
  const columns = points.value.map((point, index) => {
    const x = frame.value.left + scale.start(index);
    const columnWidth = scale.barWidth;
    const barHeight = frame.value.bottom - y(point.value);
    return {
      value: point.value,
      x,
      width: columnWidth,
      barHeight,
      // A short bar is a pill; a tall one keeps its corners round and its foot flat
      radius: Math.min(bare.value ? 4 : 10, columnWidth / 2, barHeight),
    };
  });
  // The room a label needs: a longer one keeps more of its neighbours out
  const longest = Math.max(0, ...points.value.map((point) => labelUnits(point.label)));
  const room = Math.max(40, longest * 7 + 12);
  const labels = thinOut(
    points.value.map((point, index) => ({ label: point.label, x: frame.value.left + scale.center(index) })),
    frame.value.right - frame.value.left,
    room,
  );
  return { scale, ticks, y, columns, labels };
});
const endLabels = computed(() => [points.value[0]?.label ?? '', props.endLabel ?? points.value[points.value.length - 1]?.label ?? '']);

const onMove = (event: MouseEvent) => {
  const at = offsetIn(event);
  const next = at ? bandIndex(at.x, frame.value.left, geometry.value.scale.band, points.value.length) : null;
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
        <MeiChartPlotAxes v-if="!ends" :frame="frame" :ticks="geometry.ticks" :y="geometry.y" :format="formatCompact" :labels="geometry.labels" :grid="false" />

        <!-- The tracks stand still; the bars in them grow when the range changes -->
        <g v-if="points.length && !bare">
          <path
            v-for="column in geometry.columns"
            :key="column.x"
            :d="rectPath(column.x, frame.top, column.width, frame.bottom - frame.top, 12)"
            fill="var(--mei-color-chart-track)"
          />
        </g>
        <g v-if="points.length" :key="range?.id ?? 'static'">
          <template v-for="column in geometry.columns" :key="column.x">
            <!-- Bare: a day with nothing is a stub at the foot, so the day is still there -->
            <path v-if="bare && column.value <= 0" :d="rectPath(column.x, frame.bottom - 4, column.width, 4, 2)" fill="var(--mei-color-chart-track)" />
            <!-- Tracked: a bar with nothing to show is not drawn: a pill of its own radius would read as a value -->
            <path
              v-else-if="column.value > 0"
              :d="rectPath(column.x, frame.bottom - column.barHeight, column.width, Math.max(column.barHeight, column.radius), column.radius)"
              :fill="fill"
              class="mei-chart-grow-up"
            />
          </template>
        </g>

        <!-- The goal to reach -->
        <g v-if="props.goal !== undefined && props.goal < (geometry.ticks[geometry.ticks.length - 1] ?? Infinity)">
          <line :x1="frame.left" :x2="frame.right" :y1="geometry.y(props.goal)" :y2="geometry.y(props.goal)" stroke="var(--mei-color-text-secondary)" stroke-width="1.5" stroke-dasharray="5 4" />
          <text :x="frame.right" :y="geometry.y(props.goal) - 7" text-anchor="end" dominant-baseline="auto" class="fill-foreground-icon-secondary text-[12px]">
            {{ props.goalLabel ?? '目标' }}
          </text>
        </g>

        <!-- The hovered column, outlined -->
        <path
          v-if="active && hovered !== null && geometry.columns[hovered]"
          :d="rectPath(geometry.columns[hovered]!.x - 3, frame.top - 3, geometry.columns[hovered]!.width + 6, frame.bottom - frame.top + 6, bare ? 7 : 15)"
          fill="none"
          stroke="var(--mei-color-chart-cursor)"
          stroke-width="2"
        />
      </svg>
    </div>
    <div v-if="ends && points.length" class="flex justify-between px-1.5 text-[12px] tracking-[0.2px] text-foreground-icon-tertiary">
      <p>{{ endLabels[0] }}</p>
      <p>{{ endLabels[1] }}</p>
    </div>
  </MeiChartCardShell>
</template>
