<script lang="ts">
/**
 * Ported from BoardUI `components/base/badges/counter.tsx` (MIT).
 * Figma source: Board UI → dashboard 1 sidebar counters (nodes 3731:2964,
 * 3731:2982).
 *
 * Small numeric counter pill (nav item counts, unread totals). Called Badge
 * until Nov 2026; `MeiBadge` is the same component under that name.
 *   - 12/16 semibold, tracking 0, px 4, py 1, radius/sm (4px)
 *   - primary → bg color/blue/400, white text (sits on the selected nav item)
 *   - neutral → bg color/neutral/200, text/secondary
 *
 *   <MeiCounter color="primary">3</MeiCounter>
 */
export type CounterColor = 'primary' | 'neutral';

export interface CounterProps {
  color?: CounterColor;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';

defineOptions({ name: 'MeiCounter', inheritAttrs: false });

const props = withDefaults(defineProps<CounterProps>(), { color: 'neutral' });
const attrs = useAttrs();

const styles = sortCx({
  base: 'inline-flex items-center justify-center rounded-sm px-1 py-px text-caption-1-semibold tracking-normal whitespace-nowrap',
  color: {
    primary: 'bg-accent-400 text-white',
    neutral: 'bg-badge-neutral-background text-text-secondary',
  },
});

const classes = computed(() => cx(styles.base, styles.color[props.color], attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <span v-bind="restAttrs" :class="classes"><slot /></span>
</template>
