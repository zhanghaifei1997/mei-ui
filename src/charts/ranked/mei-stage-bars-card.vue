<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's StageBarsCard.
 *
 * The stages of a funnel as a list: one round pill a stage, its width its
 * share of the first, its name in a column sized to the longest name, its
 * value and share at the other end. A stage may carry an icon drawn inside
 * the pill's left end. Hovering a row (or its tile) focuses it.
 *
 *   const stages = [
 *     { label: "Visits", value: 3640, icon: RiEyeLine },
 *     { label: "Sign-up", value: 1980, icon: RiUserAddLine },
 *     { label: "Pro", value: 610 },
 *   ];
 *   <MeiStageBarsCard title="Pipeline" :stages="stages" :delta="0.024" range="Last 30 days" tiles />
 *   <MeiStageBarsCard mono :ranges="ranges" />
 */
import type { Component } from 'vue';
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export interface StageBarsStage {
  label: string;
  value: number;
  color?: ChartColor;
  /** Drawn at the pill's left end. */
  icon?: Component;
}

export interface StageBarsRange extends ChartRange {
  stages: StageBarsStage[];
  delta?: number;
  headline?: number;
}

export interface StageBarsCardProps {
  stages?: StageBarsStage[];
  /** Every pill in one grey. */
  mono?: boolean;
  /** Draw the stages' icons. Default on. */
  showIcons?: boolean;
  title?: string;
  headline?: number;
  delta?: number;
  format?: (value: number) => string;
  range?: string;
  ranges?: StageBarsRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  /** A tile a stage under the list. */
  tiles?: boolean;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { RiBuildingLine, RiEyeLine, RiFlashlightLine, RiTeamLine, RiUserAddLine, RiVipCrownLine } from '@/icons/generated/index';
import { CHART_CYCLE, chartColor, formatInteger, formatPercent } from '@/charts/shared/chart-card-types';
import type { ChartTile } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiStageBarsCard' });

const props = withDefaults(defineProps<StageBarsCardProps>(), {
  stages: () => [],
  mono: false,
  showIcons: true,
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

/** A demo pipeline, from a visit to an enterprise deal. */
const DEMO_STAGES: StageBarsStage[] = [
  { label: '访问', value: 3640, icon: RiEyeLine },
  { label: '注册', value: 1980, icon: RiUserAddLine },
  { label: '活跃', value: 1240, icon: RiFlashlightLine },
  { label: '专业版', value: 610, icon: RiVipCrownLine },
  { label: '团队版', value: 260, icon: RiTeamLine },
  { label: '企业版', value: 90, icon: RiBuildingLine },
];

/** Three demo periods. */
const DEMO_RANGES: StageBarsRange[] = [
  { id: '7d', label: '近 7 天', delta: 0.024, stages: DEMO_STAGES },
  { id: '30d', label: '近 30 天', delta: 0.061, stages: DEMO_STAGES.map((stage) => ({ ...stage, value: Math.round(stage.value * 3.8) })) },
  { id: '90d', label: '近 90 天', delta: -0.012, stages: DEMO_STAGES.map((stage) => ({ ...stage, value: Math.round(stage.value * 11.2) })) },
];

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.stages.length ? undefined : DEMO_RANGES));
const range = computed(() => period.current.value);
const stages = computed<StageBarsStage[]>(() => range.value?.stages ?? props.stages);

/* Hover: a row or its tile; the host hears of each change */
const hovered = ref<number | null>(null);
const setHovered = (index: number | null) => {
  hovered.value = index;
  emit('hover', index);
};
const top = computed(() => stages.value[0]?.value ?? 0);
const active = computed(() => (hovered.value !== null ? stages.value[hovered.value] : undefined));
const figure = computed(() => (active.value ? active.value.value : (range.value?.headline ?? props.headline ?? top.value)));
const caption = computed(() => (active.value ? active.value.label : undefined));
const formatValue = (value: number) => (props.format ?? formatInteger)(value);

const rows = computed(() =>
  stages.value.map((stage, index) => {
    const share = top.value > 0 ? stage.value / top.value : 0;
    return {
      label: stage.label,
      icon: stage.icon,
      color: props.mono ? chartColor('neutral') : chartColor(stage.color, index),
      share,
      dimmed: hovered.value !== null && hovered.value !== index,
      current: hovered.value === index,
    };
  }),
);
const tiles = computed<ChartTile[]>(() =>
  props.tiles
    ? stages.value.map((stage, index) => ({
        label: stage.label,
        color: props.mono ? 'neutral' : (stage.color ?? CHART_CYCLE[index % CHART_CYCLE.length]!),
        value: formatValue(stage.value),
        active: hovered.value === index,
        icon: props.showIcons ? stage.icon : undefined,
      }))
    : [],
);
const title = computed(() => props.title ?? '销售管线');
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
    @tile-select="setHovered"
  >
    <div class="flex flex-col gap-2">
      <div
        v-for="(row, index) in rows"
        :key="row.label"
        class="mei-chart-mark grid grid-cols-[max-content_minmax(0,1fr)_max-content] items-center gap-3"
        :class="row.dimmed && 'mei-chart-dimmed'"
        @mouseenter="setHovered(index)"
        @mouseleave="setHovered(null)"
      >
        <span class="text-body-regular text-foreground-icon-secondary">{{ row.label }}</span>

        <div class="relative h-8 overflow-hidden rounded-full bg-chart-track">
          <div
            class="mei-chart-grow-wide absolute inset-y-0 left-0 flex items-center overflow-hidden rounded-full pl-1.5"
            :style="{ width: `${row.share * 100}%`, background: row.color }"
          >
            <!-- The icon only where the pill is wide enough to hold it -->
            <component :is="row.icon" v-if="props.showIcons && row.icon && row.share > 0.14" class="size-3.5 shrink-0 text-neutral-950 dark:text-white" aria-hidden="true" />
          </div>
        </div>

        <span class="flex items-baseline gap-1.5">
          <span class="text-body-regular text-text-primary tabular-nums">{{ formatValue(stages[index]?.value ?? 0) }}</span>
          <span class="w-9 text-right text-body-regular text-foreground-icon-tertiary tabular-nums">{{ formatPercent(row.share) }}</span>
        </span>
      </div>
    </div>
  </MeiChartCardShell>
</template>
