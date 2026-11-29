<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's ScatterChartCard.
 *
 * A correlation: a point a record, placed by two measures, a third one in its
 * size when the data carries it. Points are grouped into series, each in its
 * own colour with a legend row and a tile of its average. Hovering a point
 * swaps the figure to that record and dims the other series; the axis titles
 * sit under the plot.
 *
 *   const series = [
 *     { label: "Starter", points: [{ x: 12, y: 180, z: 40, label: "Acme" }] },
 *     { label: "Growth", points: growth, color: "chart-6" },
 *   ];
 *   <MeiScatterChartCard
 *     title="Revenue per account"
 *     :series="series"
 *     :axis-labels="['Sessions', 'Revenue']"
 *     :format="(n) => `$${formatInteger(n)}`"
 *     :format-x="(n) => `${n}k`"
 *     tiles
 *   />
 *   <MeiScatterChartCard :series="series" :bubble="false" />
 */
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export interface ScatterChartPoint {
  x: number;
  y: number;
  /** A third measure, drawn as the point's size. */
  z?: number;
  /** What the figure says while the point is hovered. */
  label?: string;
}

export interface ScatterChartSeries {
  label: string;
  points: ScatterChartPoint[];
  color?: ChartColor;
}

export interface ScatterChartRange extends ChartRange {
  series: ScatterChartSeries[];
  delta?: number;
  headline?: number | string;
}

export interface ScatterChartCardProps {
  series?: ScatterChartSeries[];
  /** Sizes by `z` whenever a point has one. Off keeps the points plain. Default on. */
  bubble?: boolean;
  /** The two axis titles, x then y. */
  axisLabels?: [string, string];
  title?: string;
  headline?: number | string;
  delta?: number;
  /** The y measure's format: the figure and the tiles. */
  format?: (value: number) => string;
  /** The x axis' format. */
  formatX?: (value: number) => string;
  range?: string;
  ranges?: ScatterChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  /** The average y of each series under the chart. */
  tiles?: boolean;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}

const points = (base: number, spread: number, count: number): ScatterChartPoint[] =>
  Array.from({ length: count }, (_, index) => {
    const x = Math.round(8 + index * (92 / (count - 1)) + ((index * 7) % 5) - 2);
    const y = Math.round(base + x * spread + ((index * 13) % 9) * 12);
    return { x, y, z: 24 + ((index * 11) % 5) * 9, label: `客户 ${index + 1}` };
  });

const plans = (scale: number): ScatterChartSeries[] => [
  { label: '起步版', points: points(90 * scale, 3.1 * scale, 6) },
  { label: '成长版', points: points(210 * scale, 6.4 * scale, 5) },
  { label: '规模版', points: points(380 * scale, 10.2 * scale, 4) },
];

/** Three demo periods of three plans. */
export const SCATTER_CHART_RANGES: ScatterChartRange[] = [
  { id: 'q2', label: '第二季度', delta: 0.068, series: plans(1) },
  { id: 'q1', label: '第一季度', delta: -0.014, series: plans(0.86) },
  { id: 'h1', label: '上半年', delta: 0.041, series: plans(1.9) },
];
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { ceiling, linearScale, niceTicks, type Point } from '@/charts/shared/chart-geometry';
import { CHART_CYCLE, chartColor, formatCompact, formatInteger, type ChartTile } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import MeiChartPlotAxes from '@/charts/shared/mei-chart-plot-axes.vue';
import { ticksCovering, usePlotBox } from '@/charts/shared/use-cartesian-plot';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiScatterChartCard' });

const props = withDefaults(defineProps<ScatterChartCardProps>(), {
  series: () => [],
  bubble: true,
  axisLabels: undefined,
  title: undefined,
  headline: undefined,
  delta: undefined,
  format: undefined,
  formatX: undefined,
  range: undefined,
  ranges: undefined,
  defaultRange: undefined,
  control: 'dropdown',
  tiles: false,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  hover: [at: { series: number; index: number } | null];
}>();

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.series.length ? undefined : SCATTER_CHART_RANGES));
const range = computed(() => period.current.value);
const groups = computed<ScatterChartSeries[]>(() => range.value?.series ?? props.series);

/* Scales: both axes numeric and round, from zero to above the largest */
const every = computed(() => groups.value.flatMap((group) => group.points));
const sized = computed(() => props.bubble && every.value.some((point) => point.z !== undefined));
const zMax = computed(() => Math.max(1, ...every.value.map((point) => point.z ?? 0)));
const formatY = (value: number) => (props.format ?? formatInteger)(value);
const formatXValue = (value: number) => (props.formatX ?? formatInteger)(value);

/* Hover: a point; its record takes the figure. A tile focuses its series. Either way the other series dim. */
const hovered = ref<{ series: number; index: number } | null>(null);
const tileHovered = ref<number | null>(null);
const focusSeries = computed(() => hovered.value?.series ?? tileHovered.value);
const active = computed(() => (hovered.value ? groups.value[hovered.value.series]?.points[hovered.value.index] : undefined));
const activeGroup = computed(() => (hovered.value ? groups.value[hovered.value.series] : undefined));
const mean = (points: ScatterChartPoint[]) => (points.length ? points.reduce((sum, point) => sum + point.y, 0) / points.length : 0);
const resting = computed<number | string>(() => range.value?.headline ?? props.headline ?? Math.round(mean(every.value)));
const figure = computed<number | string>(() => {
  if (!active.value) return resting.value;
  const name = active.value.label ?? `${activeGroup.value?.label ?? ''} ${hovered.value!.index + 1}`;
  return `${name}: ${formatY(active.value.y)}`;
});
const caption = computed(() => (active.value && activeGroup.value ? activeGroup.value.label : undefined));

/* The plot */
const plotRef = ref<HTMLElement | null>(null);
const { width, height, frame } = usePlotBox(plotRef, { top: 12, bottom: props.axisLabels ? 54 : 30 });
const geometry = computed(() => {
  const xTicks = niceTicks(ceiling(every.value.map((point) => point.x), 0.06), 6);
  const yTicks = ticksCovering(ceiling(every.value.map((point) => point.y), 0.08));
  const xTop = xTicks[xTicks.length - 1] || 1;
  const yTop = yTicks[yTicks.length - 1] || 1;
  const x = linearScale([0, xTop], [frame.value.left, frame.value.right]);
  const y = linearScale([0, yTop], [frame.value.bottom, frame.value.top]);
  const groupsLaid = groups.value.map((group) => group.points.map((point) => ({ ...point, at: { x: x(point.x), y: y(point.y) } as Point, radius: radiusOf(point) })));
  return { xTicks, yTicks, x, y, groups: groupsLaid };
});
/** A bubble's radius: 4 for the smallest third, 14 for the largest; a plain point is 5. */
const radiusOf = (point: ScatterChartPoint) => {
  if (!sized.value || point.z === undefined) return 5;
  return 4 + (Math.min(1, Math.max(0, point.z / zMax.value)) * 10);
};
const closest = (at: Point) => {
  let best: { series: number; index: number } | null = null;
  let distance = 18;
  geometry.value.groups.forEach((group, seriesIndex) =>
    group.forEach((point, index) => {
      const gap = Math.hypot(point.at.x - at.x, point.at.y - at.y) - point.radius;
      if (gap <= distance) {
        distance = gap;
        best = { series: seriesIndex, index };
      }
    }),
  );
  return best;
};
const onMove = (event: MouseEvent) => {
  const element = event.currentTarget as HTMLElement | null;
  if (!element) return;
  const box = element.getBoundingClientRect();
  const next = closest({ x: event.clientX - box.left, y: event.clientY - box.top });
  const same = (a: typeof hovered.value, b: typeof hovered.value) => a?.series === b?.series && a?.index === b?.index;
  if (!same(next, hovered.value)) {
    hovered.value = next;
    emit('hover', next);
  }
};
const onLeave = () => {
  hovered.value = null;
  emit('hover', null);
};

const tiles = computed<ChartTile[]>(() =>
  props.tiles
    ? groups.value.map((group, index) => ({
        label: group.label,
        caption: '平均值',
        color: CHART_CYCLE[index % CHART_CYCLE.length]!,
        value: formatY(Math.round(mean(group.points))),
        active: focusSeries.value === index,
      }))
    : [],
);
const title = computed(() => props.title ?? '单客户收入');
</script>

<template>
  <MeiChartCardShell
    :title="title"
    :value="figure"
    :format="formatY"
    :delta="range?.delta ?? props.delta"
    :caption="caption"
    :range="period.pill.value"
    :ranges="period.options.value"
    :control="props.control"
    :tiles="tiles"
    tiles-interactive
    :aria-label="props.ariaLabel ?? title"
    :labels="props.labels"
    @update:range="period.select($event)"
    @range-change="(id) => emit('rangeChange', id)"
    @tile-hover="(index) => (tileHovered = index)"
  >
    <div ref="plotRef" class="min-h-[260px] w-full flex-1" @mousemove="onMove" @mouseleave="onLeave">
      <svg :width="width" :height="height" class="block overflow-visible" role="img" :aria-label="props.ariaLabel ?? title">
        <MeiChartPlotAxes
          :frame="frame"
          :ticks="geometry.yTicks"
          :y="geometry.y"
          :format="(tick) => formatCompact(tick)"
          :x-ticks="geometry.xTicks"
          :x="geometry.x"
          :format-x="formatXValue"
        />
        <g v-for="(group, seriesIndex) in geometry.groups" :key="seriesIndex" class="mei-chart-mark" :class="focusSeries !== null && focusSeries !== seriesIndex && 'mei-chart-dimmed'">
          <circle
            v-for="(point, index) in group"
            :key="index"
            :cx="point.at.x"
            :cy="point.at.y"
            :r="point.radius"
            :fill="chartColor(groups[seriesIndex]?.color, seriesIndex)"
            fill-opacity="0.8"
            :stroke="chartColor(groups[seriesIndex]?.color, seriesIndex, true)"
            stroke-width="1.5"
            class="mei-chart-fade-in"
          />
        </g>
        <circle
          v-if="active && hovered && geometry.groups[hovered.series]?.[hovered.index]"
          :cx="geometry.groups[hovered.series]![hovered.index]!.at.x"
          :cy="geometry.groups[hovered.series]![hovered.index]!.at.y"
          :r="geometry.groups[hovered.series]![hovered.index]!.radius"
          :fill="chartColor(groups[hovered.series]?.color, hovered.series, true)"
          class="mei-chart-pulse"
        />
      </svg>
    </div>
    <template v-if="props.axisLabels" #footer>
      <div class="flex items-center justify-between text-body-regular text-foreground-icon-tertiary">
        <span>{{ props.axisLabels[0] }}</span>
        <span>{{ props.axisLabels[1] }}</span>
      </div>
    </template>
  </MeiChartCardShell>
</template>
