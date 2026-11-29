<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's RadarChartCard.
 *
 * A radar in a dashboard card: a polygon grid with an axis a row, a shape a
 * series. One prop picks the look — `fill` (the default) a translucent shape
 * with dots on every vertex, `dots` the same without the fill, `lines`
 * outlines to compare two series, `score` a centre disc with the average and
 * each axis' value by its label (low ones in rose). Hovering an axis swaps
 * the figure to its values and pulses the points on it.
 *
 *   const data = [
 *     { label: "Speed", desktop: 186, mobile: 80 },
 *     { label: "Reach", desktop: 305, mobile: 200 },
 *   ];
 *   <MeiRadarChartCard
 *     title="Visitors"
 *     :data="data"
 *     :series="[{ key: 'desktop', label: 'Desktop' }, { key: 'mobile', label: 'Mobile', color: 'chart-6' }]"
 *     :max="320"
 *     :delta="0.052"
 *     range="Jan – Jun"
 *   />
 *   <MeiRadarChartCard variant="score" :alert-below="30" tiles />
 *
 * `max` is the radius ceiling (default: the largest value). `tiles` adds a
 * tile an axis under the chart.
 */
import type { ChartColor, ChartRange, ChartSeries } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export type RadarChartVariant = 'fill' | 'dots' | 'lines' | 'score';

export type RadarChartRow = Record<string, string | number | null | undefined> & { label: string };

export interface RadarChartRange extends ChartRange {
  data: RadarChartRow[];
  max?: number;
  delta?: number;
  headline?: number;
}

export interface RadarChartCardProps {
  data?: RadarChartRow[];
  series?: ChartSeries[];
  /** The radius ceiling. Default the largest value. */
  max?: number;
  variant?: RadarChartVariant;
  /** For `score`: an axis under this share of the ceiling turns rose. Default 0.3. */
  alertBelow?: number;
  title?: string;
  headline?: number;
  delta?: number;
  format?: (value: number) => string;
  range?: string;
  ranges?: RadarChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  /** A tile an axis under the chart. */
  tiles?: boolean;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}

const month = (label: string, desktop: number, mobile: number): RadarChartRow => ({ label, desktop, mobile });

/** Three demo periods of two series over six axes. */
export const RADAR_CHART_RANGES: RadarChartRange[] = [
  {
    id: 'h1',
    label: '上半年',
    delta: 0.052,
    data: [month('1月', 164, 72), month('2月', 281, 176), month('3月', 213, 108), month('4月', 246, 171), month('5月', 188, 121), month('6月', 197, 134)],
  },
  {
    id: 'h2',
    label: '下半年',
    delta: 0.081,
    data: [month('7月', 221, 150), month('8月', 268, 189), month('9月', 240, 163), month('10月', 296, 204), month('11月', 255, 178), month('12月', 312, 231)],
  },
  {
    id: 'year',
    label: '全年',
    delta: 0.067,
    data: [month('1–2月', 445, 248), month('3–4月', 459, 279), month('5–6月', 385, 255), month('7–8月', 489, 339), month('9–10月', 536, 367), month('11–12月', 567, 409)],
  },
];
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { polar, polygonPath } from '@/charts/shared/chart-geometry';
import { CHART_CYCLE, chartColor, formatInteger, type ChartTile } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiRadarChartCard' });

const props = withDefaults(defineProps<RadarChartCardProps>(), {
  data: () => [],
  series: undefined,
  max: undefined,
  variant: 'fill',
  alertBelow: 0.3,
  title: undefined,
  headline: undefined,
  delta: undefined,
  format: undefined,
  range: undefined,
  ranges: undefined,
  defaultRange: 'h1',
  control: 'dropdown',
  tiles: false,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  hover: [index: number | null];
}>();

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.data.length ? undefined : RADAR_CHART_RANGES));
const range = computed(() => period.current.value);
const rows = computed<RadarChartRow[]>(() => range.value?.data ?? props.data);

/* The series: the ones named, or every field of the rows but the label */
const series = computed<Required<ChartSeries>[]>(() => {
  if (props.series?.length) return props.series.map((entry, index) => ({ ...entry, color: entry.color ?? CHART_CYCLE[index % CHART_CYCLE.length]! }));
  const first = rows.value[0];
  if (!first) return [];
  return Object.keys(first)
    .filter((key) => key !== 'label')
    .map((key, index) => ({ key, label: key, color: CHART_CYCLE[index % CHART_CYCLE.length]! }));
});
const valueOf = (row: RadarChartRow | undefined, key: string) => Number(row?.[key] ?? 0) || 0;
const ceiling = computed(() => range.value?.max ?? props.max ?? (Math.max(0, ...rows.value.flatMap((row) => series.value.map((entry) => valueOf(row, entry.key)))) || 1));
const primary = computed(() => series.value[0]);
const primaryTotal = computed(() => rows.value.reduce((sum, row) => sum + (primary.value ? valueOf(row, primary.value.key) : 0), 0));
const isScore = computed(() => props.variant === 'score');

/* Hover: an axis; the figure becomes its values, and the host hears of it */
const hovered = ref<number | null>(null);
const setHovered = (index: number | null) => {
  hovered.value = index;
  emit('hover', index);
};
const active = computed(() => (hovered.value !== null ? rows.value[hovered.value] : undefined));
const formatValue = (value: number) => (props.format ?? formatInteger)(value);
const figure = computed<number | string>(() => {
  if (active.value) return series.value.map((entry) => formatValue(valueOf(active.value, entry.key))).join(' · ');
  return range.value?.headline ?? props.headline ?? primaryTotal.value;
});
const caption = computed(() => (active.value ? active.value.label : undefined));

/* The grid: a spoke an axis, four rings, in a 320 × 260 box with the labels set outside */
const CENTER = { x: 160, y: 132 };
const RADIUS = 88;
const RINGS = [0.25, 0.5, 0.75, 1];
const count = computed(() => rows.value.length);
/** The first axis points up; the rest follow clockwise. */
const angleOf = (index: number) => (count.value > 0 ? (index / count.value) * 360 : 0);
const pointAt = (index: number, share: number) => polar(CENTER.x, CENTER.y, RADIUS * share, angleOf(index));
const rings = computed(() => RINGS.map((share) => polygonPath(rows.value.map((_, index) => pointAt(index, share)))));
const spokes = computed(() => rows.value.map((_, index) => pointAt(index, 1)));
const axisLabels = computed(() =>
  rows.value.map((row, index) => {
    const at = polar(CENTER.x, CENTER.y, RADIUS + 16, angleOf(index));
    const share = primary.value ? valueOf(row, primary.value.key) / ceiling.value : 0;
    return {
      label: row.label,
      value: primary.value ? formatValue(valueOf(row, primary.value.key)) : '',
      alert: isScore.value && share < props.alertBelow,
      // Inside the ring's circle the text would sit on the grid: anchor it away from the centre
      align: Math.abs(at.x - CENTER.x) < 12 ? 'middle' : at.x > CENTER.x ? 'start' : 'end',
      ...at,
    };
  }),
);
const shapes = computed(() =>
  series.value.map((entry, seriesIndex) => {
    const points = rows.value.map((row, index) => pointAt(index, Math.min(1, valueOf(row, entry.key) / ceiling.value)));
    return {
      key: entry.key,
      points,
      path: polygonPath(points),
      color: chartColor(entry.color, seriesIndex),
      activeColor: chartColor(entry.color, seriesIndex, true),
    };
  }),
);
const score = computed(() => {
  const key = primary.value?.key;
  if (!key || rows.value.length === 0) return 0;
  const values = rows.value.map((row) => valueOf(row, key));
  return values.reduce((sum, value) => sum + value, 0) / values.length;
});
const tiles = computed<ChartTile[]>(() => {
  if (!props.tiles || !primary.value) return [];
  return rows.value.map((row, index) => ({ label: row.label, value: formatValue(valueOf(row, primary.value!.key)), active: hovered.value === index }));
});
const title = computed(() => props.title ?? (isScore.value ? '每周得分' : '访客数'));
const fills = computed(() => props.variant === 'fill' || isScore.value);
const showsDots = computed(() => props.variant !== 'lines');
</script>

<template>
  <MeiChartCardShell
    :title="title"
    :value="figure"
    :format="formatValue"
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
    @tile-hover="setHovered"
  >
    <div class="flex w-full justify-center py-1">
      <svg viewBox="0 0 320 264" class="block w-full max-w-[420px] overflow-visible" role="img" :aria-label="props.ariaLabel ?? title">
        <!-- The grid: rings and spokes -->
        <path v-for="(ring, index) in rings" :key="index" :d="ring" fill="none" stroke="var(--mei-color-chart-neutral)" stroke-width="1" />
        <line v-for="(spoke, index) in spokes" :key="index" :x1="CENTER.x" :y1="CENTER.y" :x2="spoke.x" :y2="spoke.y" stroke="var(--mei-color-chart-neutral)" stroke-width="1" />

        <!-- The shapes, a polygon a series -->
        <g v-for="shape in shapes" :key="shape.key" class="mei-chart-mark">
          <path v-if="fills" :d="shape.path" :fill="shape.color" fill-opacity="0.4" class="mei-chart-fade-in" />
          <path :d="shape.path" fill="none" :stroke="shape.color" stroke-width="2" stroke-linejoin="round" class="mei-chart-fade-in" />
          <circle v-for="(point, index) in showsDots ? shape.points : []" :key="index" :cx="point.x" :cy="point.y" :r="3" :fill="shape.color" class="mei-chart-fade-in" />
        </g>

        <!-- The hovered axis: its points swell and pulse -->
        <g v-if="hovered !== null">
          <line v-for="(shape, seriesIndex) in shapes" :key="seriesIndex" :x1="CENTER.x" :y1="CENTER.y" :x2="shape.points[hovered]!.x" :y2="shape.points[hovered]!.y" :stroke="shape.activeColor" stroke-width="2" stroke-linecap="round" opacity="0.5" />
          <circle v-for="(shape, seriesIndex) in shapes" :key="`p-${seriesIndex}`" :cx="shape.points[hovered]!.x" :cy="shape.points[hovered]!.y" :r="4" :fill="shape.activeColor" class="mei-chart-pulse" />
          <circle v-for="(shape, seriesIndex) in shapes" :key="`d-${seriesIndex}`" :cx="shape.points[hovered]!.x" :cy="shape.points[hovered]!.y" :r="4" :fill="shape.activeColor" stroke="var(--mei-color-background-secondary-default)" stroke-width="2" />
        </g>

        <!-- The score in the middle -->
        <g v-if="isScore">
          <circle :cx="CENTER.x" :cy="CENTER.y" r="34" fill="var(--mei-color-foreground-full)" />
          <text :x="CENTER.x" :y="CENTER.y" text-anchor="middle" dominant-baseline="central" class="mei-chart-score">{{ Math.round(score) }}</text>
        </g>

        <!-- Each axis' name (and, for a score, its value) -->
        <g v-for="(axis, index) in axisLabels" :key="axis.label">
          <text
            :x="axis.x"
            :y="axis.y - (isScore ? 4 : 0)"
            :text-anchor="axis.align"
            dominant-baseline="central"
            class="mei-chart-mark cursor-pointer text-[13px]"
            :class="hovered !== null && hovered !== index && 'mei-chart-dimmed'"
            :fill="hovered === index ? 'var(--mei-color-text-primary)' : 'var(--mei-color-foreground-icon-secondary)'"
            @mouseenter="setHovered(index)"
            @mouseleave="setHovered(null)"
          >
            {{ axis.label }}
          </text>
          <text
            v-if="isScore"
            :x="axis.x"
            :y="axis.y + 12"
            :text-anchor="axis.align"
            dominant-baseline="central"
            class="mei-chart-mark cursor-pointer text-[12px] font-medium"
            :class="hovered !== null && hovered !== index && 'mei-chart-dimmed'"
            :fill="axis.alert ? 'var(--mei-color-rose-500)' : 'var(--mei-color-text-primary)'"
            @mouseenter="setHovered(index)"
            @mouseleave="setHovered(null)"
          >
            {{ axis.value }}
          </text>
        </g>
      </svg>
    </div>
  </MeiChartCardShell>
</template>
