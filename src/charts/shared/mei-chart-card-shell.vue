<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The frame every chart card is drawn in: a title, the figure with its delta
 * chip and a note, the period control on the right, the chart itself, and the
 * tiles under it. The figure rolls to a new value whenever the card swaps it
 * — resting on a total, on one point while it is hovered.
 *
 * Internal: the chart cards use it; a host can frame a chart of its own with it.
 *
 *   <MeiChartCardShell title="访问量" :value="94700" :format="formatInteger" :delta="0.082" :ranges="ranges" v-model:range="range" :tiles="tiles">
 *     <svg … />
 *   </MeiChartCardShell>
 */
import type { ChartRange, ChartTile } from './chart-card-types';

/**
 * How a card with `ranges` chooses one: a dropdown, a row of tabs, a stepper
 * (36px, or `stepper-sm` at 32px), a row of text links, or `none` — no control
 * at all, for a card whose period is chosen elsewhere.
 */
export type ChartRangeControl = 'dropdown' | 'segmented' | 'stepper' | 'stepper-sm' | 'links' | 'none';

export interface ChartCardShellProps {
  /** The small label above the figure. */
  title?: string;
  /** The figure: a number rolls to its new value, a string simply changes. */
  value?: number | string;
  format?: (value: number) => string;
  /** A fraction: 0.082 reads "+8.2%", -0.036 "-3.6%". Left out, there is no chip. */
  delta?: number;
  /** A note beside the figure: "步数", "去年". */
  caption?: string;
  range?: string;
  ranges?: ChartRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `dropdown`. */
  control?: ChartRangeControl;
  /** Figures under the chart, one per series, stage or ring. */
  tiles?: ChartTile[];
  /** The tiles answer a hover or a press (they focus their part of the chart). */
  tilesInteractive?: boolean;
  /** Whether the tiles come under the chart or over it. Default `bottom`. */
  tilesPosition?: 'top' | 'bottom';
  /** A single ink: tiles' dots come out grey. */
  mono?: boolean;
  /** The card's accessible name. Default the title. */
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}

export interface ChartCardShellLabels {
  changeRange?: string;
  previousRange?: string;
  nextRange?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import { useCountUp } from '@/hooks/use-count-up';
import { cx } from '@/utils/cx';
import { describeFraction } from './chart-card-types';
import MeiChartRangeControl from './mei-chart-range-control.vue';
import MeiChartTiles from './mei-chart-tiles.vue';
import { useChartRange } from './use-chart-range';

defineOptions({ name: 'MeiChartCardShell', inheritAttrs: false });

const props = withDefaults(defineProps<ChartCardShellProps>(), {
  title: undefined,
  value: undefined,
  format: undefined,
  delta: undefined,
  caption: undefined,
  range: undefined,
  ranges: undefined,
  defaultRange: undefined,
  control: 'dropdown',
  tiles: undefined,
  tilesInteractive: false,
  tilesPosition: 'bottom',
  mono: false,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  tileHover: [index: number | null];
  tileSelect: [index: number];
}>();
const attrs = useAttrs();

const {
  options: rangeOptions,
  selected: rangeSelected,
  select: selectRange,
} = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
});

/* The figure rolls to a new value. The count-up counts whole numbers, so one with decimals is counted in its smallest unit. */
const precision = computed(() => {
  const value = props.value;
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.min(3, (String(value).split('.')[1] ?? '').replace(/0+$/, '').length);
});
const unit = computed(() => 10 ** precision.value);
const rolled = useCountUp(() => (typeof props.value === 'number' ? Math.round(props.value * unit.value) : 0));
const figure = computed(() => {
  if (props.value === undefined || props.value === null) return '';
  if (typeof props.value === 'number') return (props.format ?? String)(rolled.value / unit.value);
  return props.value;
});
const deltaChip = computed(() => (props.delta === undefined ? undefined : describeFraction(props.delta)));
const hasHeader = computed(() => Boolean(props.title) || props.value !== undefined || props.caption !== undefined || rangeOptions.value.length > 0 || Boolean(props.range));

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div
    v-bind="restAttrs"
    role="group"
    :aria-label="props.ariaLabel ?? props.title"
    :class="cx('flex min-w-0 flex-col gap-4 rounded-2xl bg-background-secondary-default p-4 pb-3', attrs.class as string | undefined)"
  >
    <header v-if="hasHeader" class="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
      <div class="flex min-w-0 flex-col gap-0.5">
        <!-- With no figure of its own, the chip sits by the title (a gauge says its share in the dial) -->
        <div v-if="props.title" class="flex items-center gap-2">
          <p class="text-body-medium text-foreground-icon-secondary">{{ props.title }}</p>
          <MeiChip v-if="deltaChip && figure === ''" :color="deltaChip.color">{{ deltaChip.label }}</MeiChip>
        </div>
        <div v-if="figure !== '' || deltaChip || props.caption" class="flex items-center gap-2">
          <p v-if="figure !== ''" :key="figure" class="animate-number-fade text-title-1-medium text-text-primary tabular-nums">{{ figure }}</p>
          <MeiChip v-if="deltaChip && figure !== ''" :color="deltaChip.color">{{ deltaChip.label }}</MeiChip>
          <span v-if="props.caption && (figure !== '' || props.title === undefined)" class="text-body-2-medium text-text-tertiary">{{ props.caption }}</span>
        </div>
      </div>

      <slot name="control">
        <!-- Ranges: a dropdown, a row of tabs, a stepper or a row of links; a lone pill when there is nothing to choose -->
        <MeiChartRangeControl :options="rangeOptions" :selected="rangeSelected" :control="props.control" :label="props.range" :labels="props.labels" @select="selectRange" />
      </slot>
    </header>

    <MeiChartTiles
      v-if="props.tiles?.length && props.tilesPosition === 'top'"
      :tiles="props.tiles"
      :interactive="props.tilesInteractive"
      :mono="props.mono"
      @tile-hover="(index) => emit('tileHover', index)"
      @tile-select="(index) => emit('tileSelect', index)"
    />

    <slot />

    <MeiChartTiles
      v-if="props.tiles?.length && props.tilesPosition !== 'top'"
      :tiles="props.tiles"
      :interactive="props.tilesInteractive"
      :mono="props.mono"
      @tile-hover="(index) => emit('tileHover', index)"
      @tile-select="(index) => emit('tileSelect', index)"
    />

    <slot name="footer" />
  </div>
</template>
