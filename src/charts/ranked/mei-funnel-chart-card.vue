<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's FunnelChartCard.
 *
 * A funnel across the card: a column a stage, as tall as its share of the
 * first, each narrowing into the next through a neck, with a pill in its
 * middle saying what share of the top it keeps. `shape` swaps the bending
 * neck and the soft layered edges for plain trapezoids; `mono` draws every
 * stage in the text colour. Hovering a stage dims the rest and swaps the
 * figure.
 *
 *   const stages = [
 *     { label: "Link opened", value: 214 },
 *     { label: "Started", value: 126 },
 *     { label: "Converted", value: 44, color: "chart-3" },
 *   ];
 *   <MeiFunnelChartCard title="Sign-up funnel" :stages="stages" :delta="0.052" range="Last 30 days" tiles />
 *   <MeiFunnelChartCard mono shape="sharp" :ranges="ranges" />
 */
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export interface FunnelChartStage {
  label: string;
  value: number;
  color?: ChartColor;
}

export interface FunnelChartRange extends ChartRange {
  stages: FunnelChartStage[];
  delta?: number;
  headline?: number;
}

export interface FunnelChartCardProps {
  stages?: FunnelChartStage[];
  /** `curve` (default): bending necks and layered edges; `sharp`: plain trapezoids. */
  shape?: 'curve' | 'sharp';
  /** Every stage in the text colour. */
  mono?: boolean;
  title?: string;
  headline?: number;
  delta?: number;
  format?: (value: number) => string;
  range?: string;
  ranges?: FunnelChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  /** A tile a stage under the funnel. */
  tiles?: boolean;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { bandIndex, clamp, rectPath } from '@/charts/shared/chart-geometry';
import { CHART_CYCLE, chartColor, formatInteger, formatPercent } from '@/charts/shared/chart-card-types';
import type { ChartTile } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import { useChartRange } from '@/charts/shared/use-chart-range';

// Attributes (a class from the host's grid) fall through to the shell
defineOptions({ name: 'MeiFunnelChartCard' });

const props = withDefaults(defineProps<FunnelChartCardProps>(), {
  stages: () => [],
  shape: 'curve',
  mono: false,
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

/** A demo sign-up funnel, and two more periods of it. */
const DEMO_STAGES: FunnelChartStage[] = [
  { label: '打开链接', value: 214 },
  { label: '开始注册', value: 126 },
  { label: '完成注册', value: 83 },
  { label: '完成转化', value: 44 },
];
const DEMO_RANGES: FunnelChartRange[] = [
  { id: '7d', label: '近 7 天', delta: 0.038, stages: DEMO_STAGES },
  { id: '30d', label: '近 30 天', delta: 0.042, stages: DEMO_STAGES.map((stage) => ({ ...stage, value: Math.round(stage.value * 4.1) })) },
  { id: '90d', label: '近 90 天', delta: 0.097, stages: DEMO_STAGES.map((stage) => ({ ...stage, value: Math.round(stage.value * 11.6) })) },
];

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.stages.length ? undefined : DEMO_RANGES));
const range = computed(() => period.current.value);
const stages = computed<FunnelChartStage[]>(() => range.value?.stages ?? props.stages);

/* Hover: the column under the pointer */
const hovered = ref<number | null>(null);
const top = computed(() => stages.value[0]?.value ?? 0);
const active = computed(() => (hovered.value !== null ? stages.value[hovered.value] : undefined));
const figure = computed(() => (active.value ? active.value.value : (range.value?.headline ?? props.headline ?? top.value)));
const caption = computed(() => (active.value ? active.value.label : undefined));
const formatValue = (value: number) => (props.format ?? formatInteger)(value);

/* The drawing: a column a stage, necked into the next one */
const HEIGHT = 240;
const GAP = 6;
const plotRef = ref<HTMLElement | null>(null);
const { width } = useElementSize(plotRef);
const columns = computed(() => {
  const list = stages.value;
  const count = list.length;
  const columnWidth = count > 0 ? (width.value - GAP * (count - 1)) / count : 0;
  const neck = Math.min(60, columnWidth * 0.42);
  const heightOf = (value: number) => (top.value > 0 ? Math.max(6, (HEIGHT * value) / top.value) : 0);
  return list.map((stage, index) => {
    const left = index * (columnWidth + GAP);
    const right = left + columnWidth;
    const next = list[index + 1];
    const height = heightOf(stage.value);
    const from = (HEIGHT - height) / 2;
    const to = from + height;
    // The flat body, then the neck into the next column's height
    const bodyRight = next ? right - neck : right;
    const nextHeight = next ? heightOf(next.value) : height;
    const nextFrom = (HEIGHT - nextHeight) / 2;
    const nextTo = nextFrom + nextHeight;
    const mid = bodyRight + neck / 2;
    const share = top.value > 0 ? clamp(stage.value / top.value, 0, 1) : 0;
    const label = formatPercent(share);
    const pillWidth = label.length * 7.6 + 18;
    const centre = (left + bodyRight) / 2;
    const neckPath = next
      ? props.shape === 'sharp'
        ? `L${right} ${nextFrom}L${right} ${nextTo}L${bodyRight} ${to}`
        : `C${mid} ${from} ${mid} ${nextFrom} ${right} ${nextFrom}L${right} ${nextTo}C${mid} ${nextTo} ${mid} ${to} ${bodyRight} ${to}`
      : `L${right} ${to}`;
    return {
      label,
      share,
      color: props.mono ? 'currentColor' : chartColor(stage.color, index),
      activeColor: props.mono ? 'currentColor' : chartColor(stage.color, index, true),
      path: `M${left} ${from}H${bodyRight}${neckPath}H${left}Z`,
      pill: rectPath(centre - pillWidth / 2, HEIGHT / 2 - 12, pillWidth, 24, 12),
      pillText: label,
      centre,
      from,
      to,
      dimmed: hovered.value !== null && hovered.value !== index,
      current: hovered.value === index,
    };
  });
});

const tiles = computed<ChartTile[]>(() =>
  props.tiles
    ? stages.value.map((stage, index) => ({
        label: stage.label,
        color: props.mono ? 'neutral' : (stage.color ?? CHART_CYCLE[index % CHART_CYCLE.length]!),
        value: formatValue(stage.value),
        active: hovered.value === index,
      }))
    : [],
);
const title = computed(() => props.title ?? '注册漏斗');

/** The hovered stage, told to the host each time it changes (from the columns or from a tile). */
const setHovered = (next: number | null) => {
  if (next === hovered.value) return;
  hovered.value = next;
  emit('hover', next);
};

const onMove = (event: MouseEvent) => {
  const element = event.currentTarget as HTMLElement | null;
  if (!element) return;
  const count = stages.value.length;
  const columnWidth = count > 0 ? (width.value - GAP * (count - 1)) / count : 0;
  setHovered(bandIndex(event.clientX - element.getBoundingClientRect().left, 0, columnWidth + GAP, count));
};
const onLeave = () => setHovered(null);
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
    :mono="props.mono"
    :aria-label="props.ariaLabel ?? title"
    :labels="props.labels"
    @update:range="period.select($event)"
    @range-change="(id) => emit('rangeChange', id)"
    @tile-hover="setHovered"
  >
    <div ref="plotRef" class="w-full" :style="{ color: 'var(--mei-color-text-primary)' }" @mousemove="onMove" @mouseleave="onLeave">
      <svg :width="width" :height="HEIGHT" class="block w-full overflow-visible" role="img" :aria-label="props.ariaLabel ?? title">
        <!-- Re-keyed with the range: the columns grow again for new data -->
        <g v-if="stages.length" :key="range?.id ?? 'static'">
          <g v-for="column in columns" :key="column.path" class="mei-chart-mark" :class="column.dimmed && 'mei-chart-dimmed'">
            <!-- The layered edges: two ever wider, fainter outlines of the same shape -->
            <template v-if="props.shape === 'curve'">
              <path :d="column.path" fill="none" :stroke="column.current ? column.activeColor : column.color" stroke-width="18" stroke-linejoin="round" opacity="0.1" />
              <path :d="column.path" fill="none" :stroke="column.current ? column.activeColor : column.color" stroke-width="9" stroke-linejoin="round" opacity="0.2" />
            </template>
            <path :d="column.path" :fill="column.current ? column.activeColor : column.color" class="mei-chart-grow-wide" />
          </g>
          <!-- What share of the top each stage keeps -->
          <g v-for="column in columns" :key="column.pill">
            <path :d="column.pill" fill="var(--mei-color-foreground-full)" class="mei-chart-fade-in" />
            <text :x="column.centre" :y="HEIGHT / 2" text-anchor="middle" dominant-baseline="central" class="mei-chart-pill-label">{{ column.pillText }}</text>
          </g>
        </g>
      </svg>
    </div>
  </MeiChartCardShell>
</template>
