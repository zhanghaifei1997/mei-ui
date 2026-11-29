<script lang="ts">
/**
 * Ported from BoardUI `components/base/meter/meter.tsx` (MIT).
 *
 * Meter — a quantity within a known range: storage used, seats taken, a
 * password's strength. Unlike a progress bar it describes a level rather than
 * a task moving towards done, and is announced that way (role="meter").
 *
 *   <MeiMeter label="Storage" :value="72" value-label="7.2 of 10 GB" />
 *   <MeiMeter label="Seats" :value="19" :max-value="20" tone="warning" />
 *
 * It is drawn on the progress bar's track: the same rail, fill, and eased
 * translate when the value changes. `tone` colours the fill from semantic
 * tokens, so a meter can turn amber or red as it fills up.
 */
export type MeterTone = 'accent' | 'success' | 'warning' | 'error';

export interface MeterProps extends ProgressValueProps {
  label?: string;
  /** Show the formatted value at the end of the label row. Default: shown with a label. */
  showValueLabel?: boolean;
  /** Helper text under the bar. */
  description?: string;
  /** Colour of the fill. Default `accent`. */
  tone?: MeterTone;
  /** Track thickness: 4, 6 (default), or 8px. */
  size?: ProgressSize;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';
import { useProgressValue } from '@/aria/use-progress';
import MeiLabel from '@/base/input/mei-label.vue';
import MeiProgressTrack from '@/base/progress/mei-progress-track.vue';
import type { ProgressSize, ProgressValueProps } from '@/base/progress/progress-styles';

defineOptions({ name: 'MeiMeter', inheritAttrs: false });

// `showValueLabel` defaults to `undefined`, not `false`: Vue casts an absent Boolean prop to `false`,
// and "not set" has to fall through to "shown with a label".
const props = withDefaults(defineProps<MeterProps>(), { tone: 'accent', size: 'md', isIndeterminate: false, value: undefined, showValueLabel: undefined });
const attrs = useAttrs();

const tones = sortCx({
  accent: 'text-accent-500',
  success: 'text-notification-success-foreground',
  warning: 'text-chart-8-active',
  error: 'text-notification-error-foreground',
});

const { percentage, valueText, progressAttrs } = useProgressValue(props);
const showValue = computed(() => props.showValueLabel ?? props.label != null);

const classes = computed(() => cx('flex w-full flex-col gap-1.5', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-bind="{ ...restAttrs, ...progressAttrs }" role="meter" :class="classes">
    <div v-if="props.label != null || showValue" class="flex items-baseline justify-between gap-3">
      <MeiLabel v-if="props.label != null" class="min-w-0 truncate">{{ props.label }}</MeiLabel>
      <span v-else />
      <span v-if="showValue" class="shrink-0 text-body-medium text-text-secondary tabular-nums">{{ valueText }}</span>
    </div>
    <MeiProgressTrack :percentage="percentage" :size="props.size" :class="tones[props.tone]" />
    <span v-if="props.description" class="text-caption-1-medium text-text-secondary">{{ props.description }}</span>
  </div>
</template>
