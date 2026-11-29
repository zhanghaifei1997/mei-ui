<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's ActivityRingsCard.
 *
 * Goal rings the way a watch draws them: move, exercise, stand — one ring
 * each, thick, round-capped, the first ring outermost. A tile per ring sits
 * over the chart with its value; hovering a tile or a ring focuses it and
 * dims the rest. The day is the host's to choose (see MeiMostActiveDaysCard).
 *
 *   const rings = [
 *     { label: "移动", value: 1386, goal: 1600, color: "chart-3", format: (n) => `${formatInteger(n)} 卡路里` },
 *     { label: "锻炼", value: 96, goal: 120, color: "chart-2", format: formatDuration },
 *   ];
 *   <MeiActivityRingsCard title="7月10日" :rings="rings" v-model:focus="focus" />
 */
import type { ChartColor, ChartTile } from '@/charts/shared/chart-card-types';

export interface ActivityRing {
  label: string;
  value: number;
  /** What a full ring means. */
  goal: number;
  color?: ChartColor;
  /** How the value reads on its tile. Default a plain number. */
  format?: (value: number) => string;
}

export interface ActivityRingsCardProps {
  rings?: ActivityRing[];
  /** A tile per ring over the chart. Default on. */
  tiles?: boolean;
  /** The ring in focus (`v-model:focus`), by a hover on it or on its tile; `null` is none. */
  focus?: number | null;
  defaultFocus?: number | null;
  title?: string;
  ariaLabel?: string;
}

/** A day's demo rings: energy, minutes, hours. */
export const ACTIVITY_RINGS: ActivityRing[] = [
  { label: '移动', value: 1386, goal: 1600, color: 'chart-3' },
  { label: '锻炼', value: 96, goal: 120, color: 'chart-2' },
  { label: '站立', value: 9, goal: 12, color: 'chart-4' },
];
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useControllable } from '@/aria/controllable';
import { chartColor, formatInteger, trackColor } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import { ringProgress, ringSlots } from './ring-geometry';

defineOptions({ name: 'MeiActivityRingsCard' });

const props = withDefaults(defineProps<ActivityRingsCardProps>(), {
  rings: () => ACTIVITY_RINGS,
  tiles: true,
  focus: undefined,
  defaultFocus: undefined,
  title: undefined,
  ariaLabel: undefined,
});
const emit = defineEmits<{
  'update:focus': [index: number | null];
  focusChange: [index: number | null];
}>();

/* Nothing hovered is a state too: `undefined` is "not controlled", `null` is "no ring" */
const focus = useControllable<number | null>(
  () => props.focus,
  () => props.defaultFocus ?? null,
  (next) => {
    emit('update:focus', next);
    emit('focusChange', next);
  },
);

const THICKNESS = 22;
const slots = computed(() => ringSlots(props.rings.length, THICKNESS, 2));
const rings = computed(() =>
  props.rings.map((ring, index) => {
    const color = chartColor(ring.color, index);
    const slot = slots.value[index]!;
    return {
      label: ring.label,
      color,
      activeColor: chartColor(ring.color, index, true),
      format: ring.format ?? formatInteger,
      progress: ring.goal > 0 ? ring.value / ring.goal : 0,
      radius: slot.radius,
      thickness: slot.thickness,
      dimmed: focus.value !== null && focus.value !== index,
      current: focus.value === index,
    };
  }),
);
const tiles = computed<ChartTile[]>(() =>
  props.tiles
    ? rings.value.map((ring, index) => ({
        label: ring.label,
        color: ring.color,
        value: ring.format(props.rings[index]?.value ?? 0),
        active: ring.current,
      }))
    : [],
);
const title = computed(() => props.title ?? '活动');
</script>

<template>
  <MeiChartCardShell
    :title="title"
    :tiles="tiles"
    tiles-interactive
    tiles-position="top"
    :aria-label="props.ariaLabel ?? title"
    @tile-hover="(index) => (focus = index)"
    @tile-select="(index) => emit('focusChange', index)"
  >
    <div class="flex w-full justify-center py-1">
      <svg viewBox="0 0 200 200" class="block w-full max-w-[360px] overflow-visible" role="img" :aria-label="props.ariaLabel ?? title">
        <g
          v-for="(ring, index) in rings"
          :key="ring.label"
          class="mei-chart-mark"
          :class="ring.dimmed && 'mei-chart-dimmed'"
          @mouseenter="focus = index"
          @mouseleave="focus = null"
        >
          <circle cx="100" cy="100" :r="ring.radius" fill="none" :stroke="trackColor(ring.color)" :stroke-width="ring.thickness" />
          <path
            :d="ringProgress(ring.radius, ring.progress)"
            fill="none"
            :stroke="ring.current ? ring.activeColor : ring.color"
            :stroke-width="ring.thickness"
            stroke-linecap="round"
            pathLength="100"
            stroke-dasharray="100"
            class="mei-chart-ring-fill"
            :style="{ '--mei-ring-progress': ring.progress * 100 }"
          />
        </g>
      </svg>
    </div>
  </MeiChartCardShell>
</template>
