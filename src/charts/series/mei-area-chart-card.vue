<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's AreaChartCard.
 *
 * Several series as areas over time. Stacked (the default) reads as volume;
 * `overlap` lays them over each other to compare; `percent` stacks every
 * category to the full height, so it reads as share. `shape` swaps the
 * bending line for straight segments.
 *
 *   const data = [
 *     { label: "3月", search: 2400, social: 1200, email: 800 },
 *     { label: "4月", search: 2800, social: 1400, email: 700 },
 *   ];
 *   <AreaChartCard
 *     title="访问量"
 *     :data="data"
 *     :series="[{ key: 'search', label: '搜索' }, { key: 'social', label: '社交' }]"
 *     :delta="0.082"
 *     range="今年"
 *     tiles
 *   />
 *
 *   <MeiAreaChartCard variant="overlap" :ranges="ranges" />
 *
 * A row is one category: a `label` and a number per series. Left out, the
 * series are the row's other keys. Hovering swaps the figure to the
 * category's total (and the tiles to its values) and singles out the band
 * under the pointer.
 */
import { formatMonth } from '@/foundations/format';
import type { ChartColor, ChartRange, ChartSeries } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export type AreaChartVariant = 'stack' | 'overlap' | 'percent';

/** One category: a label and a number per series. */
export type AreaChartRow = Record<string, string | number | null | undefined> & { label: string };

export interface AreaChartRange extends ChartRange {
  data: AreaChartRow[];
  delta?: number;
  headline?: number;
}

export interface AreaChartCardProps {
  data?: AreaChartRow[];
  series?: ChartSeries[];
  variant?: AreaChartVariant;
  /** `curve` (default) or `sharp`. */
  shape?: 'curve' | 'sharp';
  title?: string;
  headline?: number;
  delta?: number;
  format?: (value: number) => string;
  range?: string;
  ranges?: AreaChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  /** A tile per series under the chart. */
  tiles?: boolean;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}

/** Three demo periods: this half-year, the one before, the same half a year earlier. */
export const AREA_CHART_RANGES: AreaChartRange[] = [
  {
    id: 'now',
    label: '近半年',
    delta: 0.082,
    data: [
      { label: formatMonth(3), 搜索: 2360, 社交: 1180, 邮件: 760 },
      { label: formatMonth(4), 搜索: 3040, 社交: 1460, 邮件: 870 },
      { label: formatMonth(5), 搜索: 2710, 社交: 1390, 邮件: 690 },
      { label: formatMonth(6), 搜索: 3520, 社交: 1860, 邮件: 1040 },
      { label: formatMonth(7), 搜索: 3280, 社交: 1650, 邮件: 960 },
      { label: formatMonth(8), 搜索: 4140, 社交: 2260, 邮件: 1270 },
    ],
  },
  {
    id: 'prev',
    label: '前半年',
    delta: -0.036,
    data: [
      { label: formatMonth(9), 搜索: 1980, 社交: 940, 邮件: 580 },
      { label: formatMonth(10), 搜索: 2510, 社交: 1240, 邮件: 790 },
      { label: formatMonth(11), 搜索: 2260, 社交: 1080, 邮件: 640 },
      { label: formatMonth(12), 搜索: 2830, 社交: 1570, 邮件: 850 },
      { label: formatMonth(1), 搜索: 2620, 社交: 1430, 邮件: 820 },
      { label: formatMonth(2), 搜索: 2960, 社交: 1680, 邮件: 930 },
    ],
  },
  {
    id: 'year',
    label: '去年同期',
    delta: 0.121,
    data: [
      { label: formatMonth(3), 搜索: 1420, 社交: 640, 邮件: 470 },
      { label: formatMonth(4), 搜索: 1760, 社交: 880, 邮件: 540 },
      { label: formatMonth(5), 搜索: 1610, 社交: 760, 邮件: 520 },
      { label: formatMonth(6), 搜索: 2140, 社交: 1100, 邮件: 690 },
      { label: formatMonth(7), 搜索: 1950, 社交: 1040, 邮件: 610 },
      { label: formatMonth(8), 搜索: 2430, 社交: 1320, 邮件: 760 },
    ],
  },
];
</script>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { bandScale } from '@/charts/dashboard/chart-math';
import { areaBetween, areaUnder, bandIndex, ceiling, linePath, offsetIn, thinOut, type Point } from '@/charts/shared/chart-geometry';
import { CHART_CYCLE, chartColor, formatCompact, formatInteger, formatPercent, share, type ChartTile } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import MeiChartPlotAxes from '@/charts/shared/mei-chart-plot-axes.vue';
import { ticksCovering, usePlotBox } from '@/charts/shared/use-cartesian-plot';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiAreaChartCard' });

const props = withDefaults(defineProps<AreaChartCardProps>(), {
  data: () => [],
  series: undefined,
  variant: 'stack',
  shape: 'curve',
  title: undefined,
  headline: undefined,
  delta: undefined,
  format: undefined,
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
  /** The pointer came onto a category and series, or left the plot. */
  hover: [at: { index: number; series: number } | null];
}>();

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.data.length ? undefined : AREA_CHART_RANGES));
const range = computed(() => period.current.value);
const rows = computed<AreaChartRow[]>(() => range.value?.data ?? props.data);

/* The series: the ones named, or every field of the rows but the label */
const series = computed<Required<ChartSeries>[]>(() => {
  if (props.series?.length) return props.series.map((entry, index) => ({ ...entry, color: entry.color ?? CHART_CYCLE[index % CHART_CYCLE.length]! }));
  const first = rows.value[0];
  if (!first) return [];
  return Object.keys(first)
    .filter((key) => key !== 'label')
    .map((key, index) => ({ key, label: key, color: CHART_CYCLE[index % CHART_CYCLE.length]! }));
});
const valueOf = (row: AreaChartRow | undefined, key: string): number => Number(row?.[key] ?? 0) || 0;
const isPercent = computed(() => props.variant === 'percent');
const isOverlap = computed(() => props.variant === 'overlap');

/* Hover: a category from the pointer's x, a band from its y */
const hovered = ref<{ index: number; series: number } | null>(null);
const hoverIndex = computed(() => hovered.value?.index);
const hoverSeries = computed(() => hovered.value?.series);
const totalsOf = (row: AreaChartRow) => series.value.reduce((sum, entry) => sum + valueOf(row, entry.key), 0);
const grandTotal = computed(() => rows.value.reduce((sum, row) => sum + totalsOf(row), 0));
const activeRow = computed(() => (hoverIndex.value !== undefined ? rows.value[hoverIndex.value] : undefined));
const figure = computed(() => {
  if (activeRow.value) return isPercent.value ? 1 : totalsOf(activeRow.value);
  return range.value?.headline ?? props.headline ?? (isPercent.value ? 1 : grandTotal.value);
});
const formatFigure = (value: number) => (isPercent.value ? formatPercent(value) : (props.format ?? formatInteger)(value));
/** The hovered category's name beside its figure; a share has no such thing. */
const caption = computed(() => (activeRow.value && !isPercent.value ? activeRow.value.label : undefined));

/* The plot */
const gradientPrefix = useId().replace(/[^a-zA-Z0-9_-]/g, '');
const plotRef = ref<HTMLElement | null>(null);
const { width, height, frame } = usePlotBox(plotRef);
const geometry = computed(() => {
  const list = rows.value;
  const entries = series.value;
  const scale = bandScale(frame.value.right - frame.value.left, list.length, 0, 0, 1);
  const totals = list.map(totalsOf);
  const every = isOverlap.value ? list.flatMap((row) => entries.map((entry) => valueOf(row, entry.key))) : totals;
  const ticks = isPercent.value ? [0, 0.25, 0.5, 0.75, 1] : ticksCovering(ceiling(every));
  const top = ticks[ticks.length - 1] || 1;
  const y = (value: number) => frame.value.bottom - (value / top) * (frame.value.bottom - frame.value.top);
  // Each series' band: its upper and lower edges across the categories
  const bands = entries.map(() => ({ upper: [] as Point[], lower: [] as Point[] }));
  list.forEach((row, index) => {
    const x = frame.value.left + scale.center(index);
    const total = totals[index] || 1;
    let cumulative = 0;
    entries.forEach((entry, seriesIndex) => {
      const value = valueOf(row, entry.key) / (isPercent.value ? total : 1);
      const from = isOverlap.value ? 0 : cumulative;
      cumulative += value;
      const to = isOverlap.value ? value : cumulative;
      bands[seriesIndex]!.upper.push({ x, y: y(to) });
      bands[seriesIndex]!.lower.push({ x, y: y(from) });
    });
  });
  const labels = thinOut(
    list.map((row, index) => ({ label: row.label, x: frame.value.left + scale.center(index) })),
    frame.value.right - frame.value.left,
  );
  return { scale, ticks, y, bands, labels };
});
const paths = computed(() =>
  geometry.value.bands.map((band, index) => {
    const overlap = isOverlap.value;
    return {
      area: overlap ? areaUnder(band.upper, frame.value.bottom, props.shape) : areaBetween(band.upper, band.lower, props.shape),
      edge: linePath(band.upper, props.shape),
      color: chartColor(series.value[index]!.color, index),
      activeColor: chartColor(series.value[index]!.color, index, true),
      dimmed: hoverSeries.value !== undefined && hoverSeries.value !== index,
      current: hoverSeries.value === index,
    };
  }),
);
const seriesTotals = computed(() => series.value.map((entry) => rows.value.reduce((sum, row) => sum + valueOf(row, entry.key), 0)));
/** A tile's figure: the series' total — in a share chart, its share of everything. */
const tileFigure = (index: number, row?: AreaChartRow) => {
  const total = seriesTotals.value[index] ?? 0;
  if (!isPercent.value) return formatFigure(row ? valueOf(row, series.value[index]!.key) : total);
  return formatPercent(share(row ? valueOf(row, series.value[index]!.key) : total, row ? totalsOf(row) : grandTotal.value), 1);
};
const tiles = computed<ChartTile[]>(() =>
  props.tiles
    ? series.value.map((entry, index) => ({
        label: entry.label,
        color: entry.color,
        value: tileFigure(index, activeRow.value),
        active: hoverSeries.value === index,
      }))
    : [],
);

const onMove = (event: MouseEvent) => {
  const at = offsetIn(event);
  if (!at) return;
  const index = bandIndex(at.x, frame.value.left, geometry.value.scale.band, rows.value.length);
  if (index === null) return setHovered(null);
  // The band under the pointer: the first whose edge is below it (areas are drawn bottom-up)
  let band = 0;
  const count = series.value.length;
  for (let candidate = 0; candidate < count; candidate += 1) {
    const upper = geometry.value.bands[candidate]?.upper[index];
    const lower = geometry.value.bands[candidate]?.lower[index];
    if (!upper || !lower) continue;
    if (isOverlap.value ? at.y <= upper.y : at.y >= upper.y && at.y <= lower.y) {
      band = candidate;
      break;
    }
    band = candidate;
  }
  setHovered({ index, series: band });
};
const setHovered = (next: { index: number; series: number } | null) => {
  if (next?.index === hovered.value?.index && next?.series === hovered.value?.series) return;
  hovered.value = next;
  emit('hover', next);
};
const onLeave = () => setHovered(null);
/** A tile takes the hover for its series, in the category already hovered — or the first. */
const onTileHover = (index: number | null) => {
  if (index === null) return setHovered(null);
  setHovered({ index: hoverIndex.value ?? 0, series: index });
};
</script>

<template>
  <MeiChartCardShell
    :title="props.title"
    :value="figure"
    :format="formatFigure"
    :delta="range?.delta ?? props.delta"
    :caption="caption"
    :range="period.pill.value"
    :ranges="period.options.value"
    :control="props.control"
    :tiles="tiles"
    tiles-interactive
    :aria-label="props.ariaLabel"
    :labels="props.labels"
    @update:range="period.select($event)"
    @range-change="(id) => emit('rangeChange', id)"
    @tile-hover="onTileHover"
  >
    <div ref="plotRef" class="min-h-[220px] w-full flex-1" @mousemove="onMove" @mouseleave="onLeave">
      <svg :width="width" :height="height" class="block overflow-visible" role="img" :aria-label="props.ariaLabel ?? props.title">
        <defs>
          <linearGradient v-for="(path, index) in paths" :id="`${gradientPrefix}-${index}`" :key="index" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="path.color" :stop-opacity="isOverlap ? 0.3 : 0.55" />
            <stop offset="100%" :stop-color="path.color" :stop-opacity="isOverlap ? 0.04 : 0.14" />
          </linearGradient>
        </defs>

        <MeiChartPlotAxes
          :frame="frame"
          :ticks="geometry.ticks"
          :y="geometry.y"
          :format="(tick) => (isPercent ? formatPercent(tick) : formatCompact(tick))"
          :labels="geometry.labels"
        />

        <!-- Re-keyed with the range: the areas fade in again for new data -->
        <g v-if="rows.length > 1" :key="`${range?.id ?? 'static'}-${props.variant}`">
          <g v-for="(path, index) in paths" :key="series[index]!.key" class="mei-chart-mark" :class="path.dimmed && 'mei-chart-dimmed'">
            <path :d="path.area" :fill="`url(#${gradientPrefix}-${index})`" class="mei-chart-fade-in" />
            <path :d="path.edge" fill="none" :stroke="path.current ? path.activeColor : path.color" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="mei-chart-fade-in" />
          </g>
        </g>

        <g v-if="hoverIndex !== undefined && geometry.bands[0]?.upper[hoverIndex]">
          <line
            :x1="geometry.bands[0]!.upper[hoverIndex]!.x"
            :x2="geometry.bands[0]!.upper[hoverIndex]!.x"
            :y1="frame.top"
            :y2="frame.bottom"
            stroke="var(--mei-color-chart-cursor)"
            stroke-width="1"
            stroke-dasharray="4 4"
          />
        </g>
      </svg>
    </div>
  </MeiChartCardShell>
</template>
