<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's RadialChartCard.
 *
 * Radial bars in a dashboard card. One look for each way of reading a few
 * values against a whole:
 *
 * - `rings` (default): a ring per item on a track, the first item innermost;
 * - `labels`: the same, with each ring's name set along its arc;
 * - `grid`: no tracks — the rings over a circular grid;
 * - `gauge`: one value against `max`, the share in the middle;
 * - `solid`: the gauge as one thick ring on a raised disc;
 * - `stacked`: a half gauge of segments with a legend.
 *
 *   const data = [
 *     { label: "其他", value: 90 },
 *     { label: "Safari", value: 200 },
 *     { label: "Chrome", value: 275, color: "chart-6" },
 *   ];
 *   <MeiRadialChartCard title="访问量" :data="data" :max="300" tiles />
 *   <MeiRadialChartCard variant="gauge" :ranges="ranges" />
 *
 * `max` is what a whole circle means (default: a tenth above the largest
 * ring). Hovering a ring or its tile darkens it and swaps the figure.
 */
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export type RadialChartVariant = 'rings' | 'labels' | 'grid' | 'gauge' | 'solid' | 'stacked';

export interface RadialChartItem {
  label: string;
  value: number;
  color?: ChartColor;
}

export interface RadialChartRange extends ChartRange {
  data: RadialChartItem[];
  max?: number;
  delta?: number;
  headline?: number;
}

export interface RadialChartCardProps {
  data?: RadialChartItem[];
  /** What a whole circle (or the whole half gauge) means. */
  max?: number;
  variant?: RadialChartVariant;
  title?: string;
  headline?: number;
  delta?: number;
  format?: (value: number) => string;
  range?: string;
  ranges?: RadialChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  /** A tile per item under the chart. */
  tiles?: boolean;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}

/** Demo browsers: one ring each. */
export const RADIAL_CHART_DATA: RadialChartItem[] = [
  { label: '其他', value: 84 },
  { label: 'Edge', value: 158 },
  { label: 'Firefox', value: 171 },
  { label: 'Safari', value: 196 },
  { label: 'Chrome', value: 249 },
];

/** Three demo periods, each with its own ceiling. */
export const RADIAL_CHART_RANGES: RadialChartRange[] = [
  { id: '7d', label: '近 7 天', delta: 0.052, data: RADIAL_CHART_DATA, max: 280 },
  { id: '30d', label: '近 30 天', delta: 0.081, data: RADIAL_CHART_DATA.map((item) => ({ ...item, value: Math.round(item.value * 4.3) })), max: 1200 },
  { id: '90d', label: '近 90 天', delta: -0.024, data: RADIAL_CHART_DATA.map((item) => ({ ...item, value: Math.round(item.value * 12.6) })), max: 3500 },
];
</script>

<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import { arcPath, clamp, polar } from '@/charts/shared/chart-geometry';
import { chartColor, formatInteger, formatPercent, trackColor, type ChartTile } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import { useChartRange } from '@/charts/shared/use-chart-range';
import { ringSlots } from './ring-geometry';

defineOptions({ name: 'MeiRadialChartCard' });

const props = withDefaults(defineProps<RadialChartCardProps>(), {
  data: () => [],
  max: undefined,
  variant: 'rings',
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
}, () => (props.data.length ? undefined : RADIAL_CHART_RANGES));
const range = computed(() => period.current.value);
const items = computed<RadialChartItem[]>(() => range.value?.data ?? props.data);

const single = computed(() => props.variant === 'gauge' || props.variant === 'solid');
const stacked = computed(() => props.variant === 'stacked');
/** A gauge reads its one value; the stacked gauge shares its primary's. */
const shown = computed<RadialChartItem[]>(() => (single.value ? items.value.slice(0, 1) : items.value));
const ceiling = computed(() => (range.value?.max ?? props.max ?? Math.max(0, ...items.value.map((item) => item.value)) * 1.1) || 1);

/* Hover: a ring, a segment or a tile; the host hears of each change */
const hovered = ref<number | null>(null);
const setHovered = (index: number | null) => {
  hovered.value = index;
  emit('hover', index);
};
const total = computed(() => shown.value.reduce((sum, item) => sum + item.value, 0));
const formatValue = (value: number) => (props.format ?? formatInteger)(value);
const active = computed(() => (hovered.value !== null ? shown.value[hovered.value] : undefined));
const figure = computed<number | string>(() => {
  if (single.value) return formatPercent(clamp(shown.value[0]?.value ?? 0, 0, ceiling.value) / ceiling.value);
  if (stacked.value) return formatPercent((active.value ? active.value.value : shown.value[0]?.value ?? 0) / (total.value || 1));
  if (active.value) return formatValue(active.value.value);
  return range.value?.headline ?? props.headline ?? total.value;
});
const caption = computed(() => (active.value && !single.value ? active.value.label : undefined));

/* Geometry: the first item innermost; a half gauge runs from nine o'clock, over the top, to three */
const THICKNESS = { rings: 8, labels: 8, grid: 8, gauge: 10, solid: 24, stacked: 22 };
const thickness = computed(() => THICKNESS[props.variant]);
const slots = computed(() => ringSlots(shown.value.length, thickness.value, 4, stacked.value ? 86 : 84));
const discFilter = `${useId().replace(/[^a-zA-Z0-9_-]/g, '')}-disc`;
const START = computed(() => (stacked.value ? 270 : 0));
const SWEEP = computed(() => (stacked.value ? 180 : 360));

const marks = computed(() => {
  const list = shown.value;
  const count = list.length;
  // A stacked gauge lays its segments end to end on the one ring, flat-ended, with a little air between
  const gap = stacked.value && count > 1 ? 5 : 0;
  const span = SWEEP.value - gap * count;
  // ringSlots counts inward: its first slot is the outermost ring
  const outermost = slots.value[0]!;
  let cursor = START.value;
  return list.map((item, index) => {
    // Rings: the first item is the innermost; a stacked gauge shares the outermost
    const slot = stacked.value ? outermost : slots.value[count - 1 - index]!;
    // A stacked gauge's segments are shares of the whole; a ring's fill is its value against the ceiling
    const share = clamp(item.value / (stacked.value ? total.value || 1 : ceiling.value), 0, 1);
    const length = share > 0 ? Math.max(share * span, 1) : 0;
    const from = stacked.value ? cursor : START.value;
    cursor += length + gap;
    const color = chartColor(item.color, index);
    return {
      label: item.label,
      color,
      activeColor: chartColor(item.color, index, true),
      from,
      to: from + length,
      track: arcPath(100, 100, slot.radius, START.value, START.value + SWEEP.value),
      fill: arcPath(100, 100, slot.radius, from, from + length),
      radius: slot.radius,
      thickness: slot.thickness,
      share,
      dimmed: hovered.value !== null && hovered.value !== index,
      current: hovered.value === index,
    };
  });
});

/** The stacked gauge's two round ends: a disc of the first segment's colour where it starts, of the last's where it ends. */
const caps = computed(() => {
  const list = marks.value;
  if (!stacked.value || list.length === 0) return [];
  const first = list[0]!;
  const last = list[list.length - 1]!;
  const ends = [
    { mark: first, at: first.from, index: 0 },
    { mark: last, at: last.to, index: list.length - 1 },
  ].filter((end) => end.mark.to > end.mark.from);
  return ends.map((end) => ({ ...polar(100, 100, end.mark.radius, end.at), r: end.mark.thickness / 2, color: end.mark.color, index: end.index }));
});

const tiles = computed<ChartTile[]>(() =>
  props.tiles && !single.value
    ? shown.value.map((item, index) => ({ label: item.label, color: chartColor(item.color, index), value: formatValue(item.value), active: hovered.value === index }))
    : [],
);
const title = computed(() => props.title ?? '访问量');
const isGrid = computed(() => props.variant === 'grid');
const isLabels = computed(() => props.variant === 'labels');
/** A gauge and a stacked gauge say their share in the middle; the header keeps only the title and the control. */
const headerFigure = computed<number | string | undefined>(() => (single.value || stacked.value ? undefined : figure.value));
</script>

<template>
  <MeiChartCardShell
    :title="title"
    :value="headerFigure"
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
      <svg :viewBox="stacked ? '0 0 200 118' : '0 0 200 200'" class="block w-full max-w-[360px] overflow-visible" role="img" :aria-label="props.ariaLabel ?? title">
        <defs>
          <filter :id="discFilter" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="4" flood-color="#000" flood-opacity="0.1" />
          </filter>
        </defs>

        <!-- A circular grid instead of tracks -->
        <template v-if="isGrid">
          <circle v-for="step in [0.25, 0.5, 0.75, 1]" :key="step" cx="100" cy="100" :r="84 * step" fill="none" stroke="var(--mei-color-chart-neutral)" stroke-width="1" stroke-dasharray="2 4" />
        </template>
        <!-- The disc under a solid ring -->
        <circle v-if="props.variant === 'solid'" cx="100" cy="100" r="64" fill="var(--mei-color-foreground-full)" :filter="`url(#${discFilter})`" />

        <g
          v-for="(mark, index) in marks"
          :key="mark.label"
          class="mei-chart-mark"
          :class="mark.dimmed && 'mei-chart-dimmed'"
          @mouseenter="setHovered(index)"
          @mouseleave="setHovered(null)"
        >
          <path v-if="!isGrid && !stacked" :d="mark.track" fill="none" :stroke="trackColor(mark.color)" :stroke-width="mark.thickness" />
          <path
            v-if="mark.to > mark.from"
            :d="mark.fill"
            fill="none"
            :stroke="mark.current ? mark.activeColor : mark.color"
            :stroke-width="mark.thickness"
            :stroke-linecap="stacked ? 'butt' : 'round'"
            pathLength="100"
            stroke-dasharray="100"
            class="mei-chart-ring-fill"
            :style="{ '--mei-ring-progress': 100 }"
          />
          <!-- The ring's name, just before where its arc begins -->
          <text v-if="isLabels" x="94" :y="100 - mark.radius" text-anchor="end" dominant-baseline="central" class="mei-chart-ring-label" :fill="mark.current ? mark.activeColor : 'var(--mei-color-foreground-icon-secondary)'">
            {{ mark.label }}
          </text>
        </g>

        <!-- The stacked gauge's round ends -->
        <circle
          v-for="(cap, index) in caps"
          :key="index"
          :cx="cap.x"
          :cy="cap.y"
          :r="cap.r"
          :fill="cap.color"
          class="mei-chart-fade-in"
          :class="hovered !== null && hovered !== cap.index && 'mei-chart-dimmed'"
        />

        <!-- What a gauge says in its middle -->
        <text v-if="single || stacked" x="100" :y="stacked ? 96 : 104" text-anchor="middle" dominant-baseline="middle" class="mei-chart-centre">
          {{ figure }}
        </text>
      </svg>
    </div>
  </MeiChartCardShell>
</template>
