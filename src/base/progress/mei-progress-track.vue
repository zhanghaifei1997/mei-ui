<script lang="ts">
/**
 * Ported from BoardUI `components/base/progress/progress.tsx` (`ProgressTrack`, MIT).
 * The rail and its fill, shared by MeiProgressBar and MeiMeter.
 *   <MeiProgressTrack :percentage="72" size="md" class="text-accent-500" />
 */
export interface ProgressTrackProps {
  /** 0 to 100. */
  percentage: number;
  size?: ProgressSize;
  /** Draw the indeterminate sweep instead of a fill. */
  isIndeterminate?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { useDirection } from '@/foundations/direction/direction';
import { cx } from '@/utils/cx';
import { PROGRESS_EASE, progressStyles } from './progress-styles';
import type { ProgressSize } from './progress-styles';

defineOptions({ name: 'MeiProgressTrack', inheritAttrs: false });

const props = withDefaults(defineProps<ProgressTrackProps>(), { size: 'md', isIndeterminate: false });
const attrs = useAttrs();
const direction = useDirection();

// The rail is File Upload's ring track colour, which keeps an edge on every
// surface in both themes (chart-track matches dark cards).
const classes = computed(() =>
  cx('relative w-full rounded-full bg-border-button-default text-accent-500', progressStyles.track[props.size], attrs.class as string | undefined),
);

// The fill moves by translate rather than width, so it eases on the compositor
const fillStyle = computed(() => ({ translate: `${(direction.value === 'rtl' ? 1 : -1) * (100 - Math.min(100, Math.max(0, props.percentage)))}% 0` }));
const fillClasses = cx('absolute inset-0 rounded-full bg-current transition-[translate] duration-500 motion-reduce:transition-none', PROGRESS_EASE);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-bind="restAttrs" :class="classes">
    <!-- The clip keeps the light inside the rail's length but lets the glow
         and bloom bleed past its thickness. -->
    <span v-if="props.isIndeterminate" aria-hidden="true" class="absolute inset-0 [clip-path:inset(-8px_0_round_9999px)]">
      <span
        class="absolute inset-y-0 left-0 w-2/5 animate-[bui-progress-sweep_1.6s_cubic-bezier(0.65,0,0.35,1)_infinite] rtl:[animation-direction:reverse] motion-reduce:[animation-duration:4s]"
      >
        <span class="absolute inset-0 rtl:-scale-x-100">
          <span class="absolute -inset-y-[5px] right-[10px] left-0 rounded-full bg-linear-to-r from-transparent to-current opacity-30 blur-[5px]" />
          <span class="absolute -inset-y-[1.5px] right-[4px] left-[25%] rounded-full bg-linear-to-r from-transparent to-current opacity-60 blur-[2px]" />
          <span class="absolute inset-y-0 right-0 left-[35%] rounded-full bg-linear-to-r from-transparent to-current" />
        </span>
      </span>
    </span>
    <span v-else class="absolute inset-0 overflow-hidden rounded-full">
      <span :class="fillClasses" :style="fillStyle" />
    </span>
  </div>
</template>
