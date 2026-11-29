<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's HeatmapChartCard.
 *
 * A matrix heatmap: weekday × hour, region × month — anything with two axes.
 * A cell mixes the accent into the chart track by its value, so the ramp
 * follows the theme in both modes. Hovering a cell rings it, darkens its row
 * and column labels and swaps the figure to the cell's value; a "少 →
 * 多" legend sits under the grid. Plain CSS grid, no chart library.
 *
 *   const columns = ["3月", "4月", "5月"];
 *   const rows = [{ label: "华东", values: [42, 48, 55] }, { label: "华北", values: [21, 25, 29] }];
 *   <MeiHeatmapChartCard title="各地区收入" :columns="columns" :rows="rows" color="chart-7" :max="80" :delta="0.118" range="上半年" />
 *   <MeiHeatmapChartCard :ranges="ranges" />
 */
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export interface HeatmapChartRow {
  label: string;
  /** One a column; a missing one leaves its cell empty. */
  values: (number | undefined)[];
}

export interface HeatmapChartRange extends ChartRange {
  rows: HeatmapChartRow[];
  columns?: string[];
  max?: number;
  delta?: number;
  headline?: number;
}

export interface HeatmapChartCardProps {
  columns?: string[];
  rows?: HeatmapChartRow[];
  /** The ramp's accent. Default the palette's blue. */
  color?: ChartColor;
  /** The value of a fully saturated cell. Default the largest value. */
  max?: number;
  title?: string;
  headline?: number;
  delta?: number;
  format?: (value: number) => string;
  range?: string;
  ranges?: HeatmapChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  ariaLabel?: string;
  labels?: HeatmapChartLabels;
}

export interface HeatmapChartLabels extends ChartCardShellLabels {
  less?: string;
  more?: string;
}

const HOURS = ['00', '02', '04', '06', '08', '10', '12', '14', '16', '18', '20', '22'];
const WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

/** A demo week: when people are on, by two-hour slot. */
const week = (scale: number): HeatmapChartRow[] =>
  [0.9, 0.95, 1, 1, 0.97, 0.5, 0.3].map((dayFactor, index) => ({
    label: WEEKDAYS[index]!,
    values: [0.04, 0.02, 0.03, 0.12, 0.42, 0.78, 0.95, 0.88, 0.97, 0.74, 0.45, 0.2].map((hour) => Math.round(hour * dayFactor * scale)),
  }));

/** Three demo periods. */
export const HEATMAP_CHART_RANGES: HeatmapChartRange[] = [
  { id: '7d', label: '近 7 天', delta: 0.052, rows: week(120), columns: HOURS, max: 120 },
  { id: '30d', label: '近 30 天', delta: 0.084, rows: week(520), columns: HOURS, max: 520 },
  { id: '90d', label: '近 90 天', delta: -0.019, rows: week(1480), columns: HOURS, max: 1480 },
];
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { chartColor, formatInteger } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiHeatmapChartCard' });

const props = withDefaults(defineProps<HeatmapChartCardProps>(), {
  columns: () => HOURS,
  rows: () => [],
  color: 'chart-6',
  max: undefined,
  title: undefined,
  headline: undefined,
  delta: undefined,
  format: undefined,
  range: undefined,
  ranges: undefined,
  defaultRange: undefined,
  control: 'dropdown',
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  hover: [at: { row: number; column: number } | null];
}>();

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.rows.length ? undefined : HEATMAP_CHART_RANGES));
const range = computed(() => period.current.value);
const rows = computed<HeatmapChartRow[]>(() => range.value?.rows ?? props.rows);
const columns = computed<string[]>(() => range.value?.columns ?? props.columns);

/* Hover: one cell; the host hears of each change */
const hovered = ref<{ row: number; column: number } | null>(null);
const setHovered = (at: { row: number; column: number } | null) => {
  hovered.value = at;
  emit('hover', at);
};
const every = computed(() => rows.value.flatMap((row) => row.values.filter((value): value is number => typeof value === 'number' && Number.isFinite(value))));
const total = computed(() => every.value.reduce((sum, value) => sum + value, 0));
const saturated = computed(() => range.value?.max ?? props.max ?? (Math.max(0, ...every.value) || 1));
const active = computed(() => {
  if (!hovered.value) return undefined;
  const row = rows.value[hovered.value.row];
  const value = row?.values[hovered.value.column];
  return value === undefined ? undefined : { value, row: row?.label ?? '', column: columns.value[hovered.value.column] ?? '' };
});
const figure = computed(() => (active.value ? active.value.value : (range.value?.headline ?? props.headline ?? total.value)));
const caption = computed(() => (active.value ? `${active.value.row} · ${active.value.column}` : undefined));
const formatValue = (value: number) => (props.format ?? formatInteger)(value);

/* The ramp: the accent mixed into the track, from a tint to the full colour */
const accent = computed(() => chartColor(props.color));
const tint = (value: number | undefined) =>
  value === undefined || !Number.isFinite(value)
    ? 'var(--mei-color-chart-track)'
    : `color-mix(in oklab, ${accent.value} ${Math.round(6 + Math.min(1, Math.max(0, value / saturated.value)) * 94)}%, var(--mei-color-chart-track))`;
const grid = computed(() =>
  rows.value.map((row, rowIndex) => ({
    label: row.label,
    dimmed: hovered.value !== null && hovered.value.row !== rowIndex,
    cells: columns.value.map((column, columnIndex) => {
      const value = row.values[columnIndex];
      return {
        value,
        background: tint(value),
        dimmed: hovered.value !== null && (hovered.value.row !== rowIndex || hovered.value.column !== columnIndex),
        current: hovered.value?.row === rowIndex && hovered.value.column === columnIndex,
        name: `${row.label} ${column}：${value === undefined ? '' : formatValue(value)}`,
      };
    }),
  })),
);
const columnState = computed(() => columns.value.map((column, index) => ({ label: column, dimmed: hovered.value !== null && hovered.value.column !== index })));
const legend = computed(() => [0, 0.25, 0.5, 0.75, 1].map((step) => tint(step * saturated.value)));
const title = computed(() => props.title ?? '活跃用户');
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
    :aria-label="props.ariaLabel ?? title"
    :labels="props.labels"
    @update:range="period.select($event)"
    @range-change="(id) => emit('rangeChange', id)"
  >
    <div class="mei-chart-heatmap grid items-center gap-[5px]" :style="{ gridTemplateColumns: `max-content repeat(${columns.length}, minmax(0, 1fr))` }" @mouseleave="setHovered(null)">
      <span v-for="(column, columnIndex) in columnState" :key="column.label" :style="{ gridColumn: columnIndex + 2 }" class="mei-chart-mark text-center text-[12px] text-foreground-icon-tertiary" :class="column.dimmed && 'opacity-50'">
        {{ column.label }}
      </span>

      <template v-for="(row, rowIndex) in grid" :key="row.label">
        <span class="mei-chart-mark pr-2 text-[13px] text-foreground-icon-tertiary" :class="row.dimmed && 'opacity-50'">{{ row.label }}</span>
        <div
          v-for="(cell, columnIndex) in row.cells"
          :key="columnIndex"
          class="mei-chart-mark aspect-square w-full rounded-[5px] outline-none transition-[box-shadow,opacity] duration-150 hover:shadow-[0_0_0_2px_var(--mei-color-chart-cursor)] focus-visible:shadow-[0_0_0_2px_var(--mei-color-chart-cursor)]"
          :class="cell.dimmed && 'mei-chart-dimmed'"
          :style="{ background: cell.background }"
          role="img"
          :aria-label="cell.name"
          :title="cell.name"
          tabindex="-1"
          @mouseenter="setHovered({ row: rowIndex, column: columnIndex })"
        />
      </template>
    </div>

    <!-- Which end of the ramp is which -->
    <div class="flex items-center justify-end gap-1.5 text-[12px] text-foreground-icon-tertiary">
      <span>{{ props.labels?.less ?? '少' }}</span>
      <span v-for="(step, index) in legend" :key="index" class="size-3 rounded-[3px]" :style="{ background: step }" aria-hidden="true" />
      <span>{{ props.labels?.more ?? '多' }}</span>
    </div>
  </MeiChartCardShell>
</template>
