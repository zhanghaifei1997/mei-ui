<script lang="ts">
/**
 * Ported from BoardUI `components/base/progress/progress.tsx` (`ProgressBar`, MIT).
 * How far along a task is: an upload, an import, an onboarding checklist,
 * announced with its label and value, formatted for the locale.
 *
 *   <MeiProgressBar label="Uploading Q3-report.pdf" :value="64" />
 *   <MeiProgressBar label="Preparing export" is-indeterminate />
 *
 * The bar is the agent limits card's rounded rail with an accent fill. The fill
 * moves by translate rather than width, so it eases to each new value on the
 * compositor (500ms, the card's ease-out).
 */
export interface ProgressBarProps extends ProgressValueProps {
  label?: string;
  /** Show the formatted value at the end of the label row. Default: shown with a label. */
  showValueLabel?: boolean;
  /** Helper text under the bar. */
  description?: string;
  /** Track thickness: 4, 6 (default), or 8px. */
  size?: ProgressSize;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { useProgressValue } from '@/aria/use-progress';
import MeiLabel from '@/base/input/mei-label.vue';
import MeiProgressTrack from './mei-progress-track.vue';
import type { ProgressSize, ProgressValueProps } from './progress-styles';

defineOptions({ name: 'MeiProgressBar', inheritAttrs: false });

// `showValueLabel` defaults to `undefined`, not `false`: Vue casts an absent Boolean prop to `false`,
// and "not set" has to fall through to "shown with a label".
const props = withDefaults(defineProps<ProgressBarProps>(), { size: 'md', isIndeterminate: false, value: undefined, showValueLabel: undefined });
const attrs = useAttrs();

const { percentage, valueText, progressAttrs } = useProgressValue(props);
const showValue = computed(() => props.showValueLabel ?? (props.label != null && !props.isIndeterminate));

const classes = computed(() => cx('flex w-full flex-col gap-1.5', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-bind="{ ...restAttrs, ...progressAttrs }" role="progressbar" :class="classes">
    <div v-if="props.label != null || showValue" class="flex items-baseline justify-between gap-3">
      <MeiLabel v-if="props.label != null" class="min-w-0 truncate">{{ props.label }}</MeiLabel>
      <span v-else />
      <span v-if="showValue" class="shrink-0 text-body-medium text-text-secondary tabular-nums">{{ valueText }}</span>
    </div>
    <MeiProgressTrack :percentage="percentage" :size="props.size" :is-indeterminate="props.isIndeterminate" />
    <span v-if="props.description" class="text-caption-1-medium text-text-secondary">{{ props.description }}</span>
  </div>
</template>
