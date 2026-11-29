<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's ComboChartCard.
 *
 * Volume and a rate on one canvas: round bars on the left axis, a line on the
 * right axis with a scale and a format of its own, so counts and percentages
 * sit together without one flattening the other. Hovering a category darkens
 * its bar, dims the rest, puts a pulsing point on the line and swaps the
 * figure; the title carries the line's value. Tiles hold the bar total and
 * the line's average.
 *
 *   const data = [
 *     { label: "1月", sessions: 4200, rate: 2.4 },
 *     { label: "2月", sessions: 4800, rate: 2.6 },
 *   ];
 *   <MeiComboChartCard
 *     title="会话"
 *     :data="data"
 *     :bar="{ key: 'sessions', label: '会话' }"
 *     :line="{ key: 'rate', label: '转化率', color: 'chart-6', format: (n) => `${n}%` }"
 *     :delta="0.094"
 *     :ranges="ranges"
 *     tiles
 *   />
 */
import { MONTHS } from '@/charts/dashboard/chart-math';
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

/** One of the two measures: a field of every row, a name, and how its axis writes it. */
export interface ComboChartMeasure {
  key: string;
  label: string;
  color?: ChartColor;
  format?: (value: number) => string;
}

export type ComboChartRow = Record<string, string | number | null | undefined> & { label: string };

export interface ComboChartRange extends ChartRange {
  data: ComboChartRow[];
  delta?: number;
  headline?: number;
}

export interface ComboChartCardProps {
  data?: ComboChartRow[];
  /** The bars: counted on the left axis. */
  bar?: ComboChartMeasure;
  /** The line: read on the right axis. */
  line?: ComboChartMeasure;
  title?: string;
  headline?: number;
  delta?: number;
  format?: (value: number) => string;
  range?: string;
  ranges?: ComboChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  /** The bar total and the line's average under the chart. */
  tiles?: boolean;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}

export const COMBO_CHART_BAR: ComboChartMeasure = { key: 'sessions', label: '会话' };
export const COMBO_CHART_LINE: ComboChartMeasure = { key: 'rate', label: '转化率', color: 'chart-6', format: (value) => `${value.toFixed(1)}%` };

const rateOf = (sessions: number) => Math.round((2 + (sessions / 10500) * 3.3) * 10) / 10;
const byMonth = (sessions: number[]) => sessions.map((value, index) => ({ label: MONTHS[index]!, sessions: value, rate: rateOf(value) }));

/** Three demo periods: a year by month, the year before, and six quarters. */
export const COMBO_CHART_RANGES: ComboChartRange[] = [
  { id: 'year', label: '今年', delta: 0.094, data: byMonth([3840, 4210, 5630, 5480, 6920, 7710, 7460, 8150, 8690, 8020, 9340, 9960]) },
  { id: 'prev', label: '去年', delta: -0.028, data: byMonth([3210, 3560, 4870, 4520, 5790, 6240, 5960, 6680, 7130, 6520, 7740, 8310]) },
  {
    id: 'quarters',
    label: '近 6 个季度',
    delta: 0.151,
    data: [11600, 16900, 22400, 20100, 25300, 29600].map((sessions, index) => ({ label: ['三季度', '四季度', '一季度', '二季度', '三季度', '四季度'][index]!, sessions, rate: rateOf(sessions / 3) })),
  },
];
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { bandScale } from '@/charts/dashboard/chart-math';
import { bandIndex, ceiling, linePath, offsetIn, rectPath, thinOut, type Point } from '@/charts/shared/chart-geometry';
import { CHART_CYCLE, chartColor, formatCompact, formatInteger, type ChartTile } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import MeiChartPlotAxes from '@/charts/shared/mei-chart-plot-axes.vue';
import { ticksCovering, usePlotBox } from '@/charts/shared/use-cartesian-plot';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiComboChartCard' });

const props = withDefaults(defineProps<ComboChartCardProps>(), {
  data: () => [],
  bar: () => COMBO_CHART_BAR,
  line: () => COMBO_CHART_LINE,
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
  hover: [index: number | null];
}>();

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.data.length ? undefined : COMBO_CHART_RANGES));
const range = computed(() => period.current.value);
const rows = computed<ComboChartRow[]>(() => range.value?.data ?? props.data);

const barValue = (row: ComboChartRow | undefined) => Number(row?.[props.bar.key] ?? 0) || 0;
const lineValue = (row: ComboChartRow | undefined) => Number(row?.[props.line.key] ?? 0) || 0;
const formatBar = (value: number) => (props.bar.format ?? formatInteger)(value);
const formatLine = (value: number) => (props.line.format ?? formatInteger)(value);

/* Hover: a category; its bar darkens, the others dim */
const hovered = ref<number | null>(null);
const activeRow = computed(() => (hovered.value !== null ? rows.value[hovered.value] : undefined));
const barTotal = computed(() => rows.value.reduce((sum, row) => sum + barValue(row), 0));
const lineMean = computed(() => {
  const total = rows.value.reduce((sum, row) => sum + lineValue(row), 0);
  return rows.value.length ? total / rows.value.length : 0;
});
const figure = computed(() => (activeRow.value ? barValue(activeRow.value) : (range.value?.headline ?? props.headline ?? barTotal.value)));
const title = computed(() => `${props.bar.label} · ${props.line.label} ${formatLine(activeRow.value ? lineValue(activeRow.value) : lineMean.value)}`);

/* The plot: bars on the left axis, the line on the right */
const barColor = computed(() => chartColor(props.bar.color, 0));
const barActive = computed(() => chartColor(props.bar.color, 0, true));
const lineColor = computed(() => chartColor(props.line.color, 1));
const plotRef = ref<HTMLElement | null>(null);
const { width, height, frame } = usePlotBox(plotRef, { right: 48 });
const geometry = computed(() => {
  const scale = bandScale(frame.value.right - frame.value.left, rows.value.length, 0.35, 0, 1);
  const barTicks = ticksCovering(ceiling(rows.value.map(barValue)));
  // Each axis gets round ticks of its own that still cover its largest value
  const lineTicks = ticksCovering(ceiling(rows.value.map(lineValue)), barTicks.length);
  const barTop = barTicks[barTicks.length - 1] || 1;
  const lineTop = lineTicks[lineTicks.length - 1] || 1;
  const span = frame.value.bottom - frame.value.top;
  const yBar = (value: number) => frame.value.bottom - (value / barTop) * span;
  const yLine = (value: number) => frame.value.bottom - (value / lineTop) * span;
  const bars = rows.value.map((row, index) => {
    const value = barValue(row);
    const width = scale.barWidth;
    return { value, x: frame.value.left + scale.start(index), y: yBar(value), width, height: frame.value.bottom - yBar(value), radius: width / 2 };
  });
  const line: Point[] = rows.value.map((row, index) => ({ x: frame.value.left + scale.center(index), y: yLine(lineValue(row)) }));
  const labels = thinOut(
    rows.value.map((row, index) => ({ label: row.label, x: frame.value.left + scale.center(index) })),
    frame.value.right - frame.value.left,
  );
  return { scale, barTicks, lineTicks, yBar, yLine, bars, line, labels };
});
const line = computed(() => linePath(geometry.value.line));

const tiles = computed<ChartTile[]>(() => {
  if (!props.tiles) return [];
  const tileColor = (color: ChartColor | undefined, index: number) => (color ?? CHART_CYCLE[index] ?? 'neutral') as ChartTile['color'];
  return [
    { label: props.bar.label, caption: '合计', color: tileColor(props.bar.color, 0), value: formatBar(barTotal.value) },
    { label: props.line.label, caption: '平均', color: tileColor(props.line.color, 1), value: formatLine(lineMean.value) },
  ];
});

const onMove = (event: MouseEvent) => {
  const at = offsetIn(event);
  const next = at ? bandIndex(at.x, frame.value.left, geometry.value.scale.band, rows.value.length) : null;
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
    :title="title"
    :value="figure"
    :format="formatBar"
    :delta="range?.delta ?? props.delta"
    :range="period.pill.value"
    :ranges="period.options.value"
    :control="props.control"
    :tiles="tiles"
    :aria-label="props.ariaLabel"
    :labels="props.labels"
    @update:range="period.select($event)"
    @range-change="(id) => emit('rangeChange', id)"
  >
    <div ref="plotRef" class="min-h-[220px] w-full flex-1" @mousemove="onMove" @mouseleave="onLeave">
      <svg :width="width" :height="height" class="block overflow-visible" role="img" :aria-label="props.ariaLabel ?? title">
        <MeiChartPlotAxes
          :frame="frame"
          :ticks="geometry.barTicks"
          :y="geometry.yBar"
          :format="formatCompact"
          :right-ticks="geometry.lineTicks"
          :right-y="geometry.yLine"
          :format-right="(tick) => formatLine(tick)"
          :labels="geometry.labels"
        />

        <!-- Re-keyed with the range: the bars grow again for new data -->
        <g v-if="rows.length" :key="range?.id ?? 'static'">
          <!-- A bar with nothing to show is not drawn: a pill of its own radius would read as a value -->
          <template v-for="(bar, index) in geometry.bars" :key="index">
            <path
              v-if="bar.value > 0"
              :d="rectPath(bar.x, bar.y, bar.width, Math.max(bar.height, bar.radius), bar.radius)"
              class="mei-chart-mark mei-chart-grow-up"
              :class="hovered !== null && hovered !== index && 'mei-chart-dimmed'"
              :fill="hovered === index ? barActive : barColor"
            />
          </template>
          <path :d="line" fill="none" :stroke="lineColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="mei-chart-fade-in" />
          <circle v-for="(point, index) in geometry.line" :key="index" :cx="point.x" :cy="point.y" :r="3.5" :fill="lineColor" stroke="var(--mei-color-background-secondary-default)" stroke-width="2" />
        </g>

        <g v-if="activeRow && hovered !== null && geometry.line[hovered]">
          <circle :cx="geometry.line[hovered]!.x" :cy="geometry.line[hovered]!.y" :r="5" :fill="lineColor" class="mei-chart-pulse" />
          <circle :cx="geometry.line[hovered]!.x" :cy="geometry.line[hovered]!.y" :r="5" :fill="lineColor" stroke="var(--mei-color-background-secondary-default)" stroke-width="2.5" />
        </g>
      </svg>
    </div>
  </MeiChartCardShell>
</template>
