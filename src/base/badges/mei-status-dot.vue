<script lang="ts">
/**
 * Ported from BoardUI `components/base/badges/status-dot.tsx` (MIT).
 * Figma source: Board UI → dashboard 1 status dropdown dots (node 3731:3266).
 *
 * 12×12 status indicator: a 6px solid dot centered on a tinted halo, used
 * inside selects and tables.
 *   green  → halo color/green/100,  dot color/green/500
 *   yellow → halo color/yellow/200, dot color/yellow/500
 *   indigo → halo color/indigo/100, dot color/indigo/500
 * In dark mode only the halo drops to 40% opacity; the center dot stays solid.
 *
 *   <MeiStatusDot color="yellow" />
 */
export type StatusDotColor = 'green' | 'yellow' | 'indigo';

export interface StatusDotProps {
  color?: StatusDotColor;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';

defineOptions({ name: 'MeiStatusDot', inheritAttrs: false });

const props = withDefaults(defineProps<StatusDotProps>(), { color: 'green' });
const attrs = useAttrs();

const styles = sortCx({
  base: 'inline-flex size-3 shrink-0 items-center justify-center rounded-full',
  halo: {
    green: 'bg-status-dot-green-halo',
    yellow: 'bg-status-dot-yellow-halo',
    indigo: 'bg-status-dot-indigo-halo',
  },
  dot: {
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    indigo: 'bg-indigo-500',
  },
});

const classes = computed(() => cx(styles.base, styles.halo[props.color], attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <span v-bind="restAttrs" aria-hidden="true" :class="classes">
    <span :class="cx('size-1.5 rounded-full', styles.dot[props.color])" />
  </span>
</template>
