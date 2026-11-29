<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The figures under (or over) a chart: a row of tiles, three to a row, the
 * last row's few stretched to the full width. Each names a series, a stage
 * or a ring with a dot in its colour, and shows its value. Interactive tiles
 * focus their part of the chart.
 *
 * Internal: MeiChartCardShell places them.
 */
import type { ChartTile } from './chart-card-types';

export interface ChartTilesProps {
  tiles: ChartTile[];
  /** The tiles answer a hover or a press. */
  interactive?: boolean;
  /** A single ink: the dots come out grey. */
  mono?: boolean;
}
</script>

<script setup lang="ts">
import { chartColor } from './chart-card-types';

defineOptions({ name: 'MeiChartTiles' });

const props = withDefaults(defineProps<ChartTilesProps>(), { interactive: false, mono: false });
const emit = defineEmits<{
  tileHover: [index: number | null];
  tileSelect: [index: number];
}>();

/** The tile's dot, in its colour — grey for a single ink, none for a tile that stands for no series. */
const dotOf = (tile: ChartTile) => {
  if (props.mono) return chartColor('neutral');
  return tile.color === undefined ? undefined : chartColor(tile.color);
};
</script>

<template>
  <div class="flex flex-wrap gap-2">
    <!-- A tile is at least wide enough for its label: a narrow card gets two a row, not three cut short -->
    <component
      :is="props.interactive ? 'button' : 'div'"
      v-for="(tile, index) in props.tiles"
      :key="tile.label"
      :type="props.interactive ? 'button' : undefined"
      class="mei-chart-tile flex min-w-[7.5rem] flex-1 flex-col gap-0.5 rounded-2xl bg-foreground-full px-3 py-2.5 text-left outline-none transition-[box-shadow] duration-150"
      :class="props.interactive && 'cursor-pointer hover:shadow-[0_0_0_2px_var(--mei-color-border-focus-ring)] focus-visible:ring-2 focus-visible:ring-border-focus-ring'"
      :style="tile.active ? { boxShadow: '0 0 0 2px var(--mei-color-border-focus-ring)' } : undefined"
      @mouseenter="props.interactive && emit('tileHover', index)"
      @mouseleave="props.interactive && emit('tileHover', null)"
      @click="props.interactive && emit('tileSelect', index)"
    >
      <span class="flex items-center gap-1.5 text-body-regular text-foreground-icon-secondary">
        <span v-if="tile.icon" class="flex size-3.5 shrink-0 items-center justify-center" aria-hidden="true">
          <component :is="tile.icon" class="size-3.5" />
        </span>
        <span v-else-if="dotOf(tile)" class="size-3 shrink-0 rounded" :style="{ background: dotOf(tile) }" aria-hidden="true" />
        <span class="truncate">{{ tile.label }}</span>
        <span v-if="tile.caption" class="truncate text-foreground-icon-tertiary">· {{ tile.caption }}</span>
      </span>
      <span v-if="tile.value !== undefined" class="text-title-2-medium text-text-primary tabular-nums">{{ tile.value }}</span>
    </component>
  </div>
</template>
