<script lang="ts">
/**
 * Ported from BoardUI `components/base/badges/chip.tsx` (MIT).
 * Colored label chip for statuses, deltas, prices and roles. See
 * `badge-styles.ts` for the variant and colour matrix.
 *
 *   <MeiChip color="lime">Completed</MeiChip>
 *   <MeiChip color="purple" variant="subtle">+14.8%</MeiChip>
 */
export interface ChipProps {
  /** Emphasis level. Default `bold`. */
  variant?: ChipVariant;
  /** Semantic colour pair. Default `neutral`. */
  color?: ChipColor;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { chipStyles } from './badge-styles';
import type { ChipColor, ChipVariant } from './badge-styles';

defineOptions({ name: 'MeiChip', inheritAttrs: false });

const props = withDefaults(defineProps<ChipProps>(), { variant: 'bold', color: 'neutral' });
const attrs = useAttrs();

const classes = computed(() =>
  cx(chipStyles.base, chipStyles.variant[props.variant], chipStyles.color[props.color], attrs.class as string | undefined),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <span v-bind="restAttrs" :class="classes"><slot /></span>
</template>
