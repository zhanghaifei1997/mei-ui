<script lang="ts">
/**
 * Ported from BoardUI `components/base/progress/progress.tsx` (`ProgressCircle`, MIT).
 * A ring for tight spots: a file tile, a table cell, a checklist header. Name
 * it with `aria-label`. The arc draws by stroke-dashoffset, a paint-only change
 * on a few pixels of SVG, eased like the bar; indeterminate, it is Spinner's
 * orbiting light. Its colour comes from `class` (text colour); default accent.
 *
 *   <MeiProgressCircle :value="64" aria-label="Upload" />
 *   <MeiProgressCircle size="lg" is-indeterminate aria-label="Loading" />
 */
export interface ProgressCircleProps extends ProgressValueProps {
  /** 16, 24 (default), or 32px. */
  size?: ProgressSize;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { useProgressValue } from '@/aria/use-progress';
import MeiSpinnerGlyph from '@/base/spinner/mei-spinner-glyph.vue';
import { PROGRESS_EASE, progressStyles } from './progress-styles';
import type { ProgressSize, ProgressValueProps } from './progress-styles';

defineOptions({ name: 'MeiProgressCircle', inheritAttrs: false });

const props = withDefaults(defineProps<ProgressCircleProps>(), { size: 'md', isIndeterminate: false, value: undefined });
const attrs = useAttrs();

const { percentage, progressAttrs } = useProgressValue(props);
const ring = computed(() => progressStyles.ring[props.size]);
const radius = computed(() => (ring.value.box - ring.value.line) / 2);
const circumference = computed(() => 2 * Math.PI * radius.value);
const dashoffset = computed(() => circumference.value * (1 - percentage.value / 100));

const svgClasses = computed(() => cx('-rotate-90 text-accent-500', attrs.class as string | undefined));
const arcClasses = cx('transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none', PROGRESS_EASE);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-bind="{ ...restAttrs, ...progressAttrs }" role="progressbar" class="inline-flex shrink-0">
    <MeiSpinnerGlyph v-if="props.isIndeterminate" :size="(ring.spinner as 'sm' | 'lg' | 'xl')" :class="attrs.class as string | undefined" />
    <svg v-else aria-hidden="true" :width="ring.box" :height="ring.box" :viewBox="`0 0 ${ring.box} ${ring.box}`" :class="svgClasses">
      <circle :cx="ring.box / 2" :cy="ring.box / 2" :r="radius" fill="none" :stroke-width="ring.line" class="stroke-border-button-default" />
      <circle
        :cx="ring.box / 2"
        :cy="ring.box / 2"
        :r="radius"
        fill="none"
        stroke="currentColor"
        :stroke-width="ring.line"
        stroke-linecap="round"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="dashoffset"
        :class="arcClasses"
      />
    </svg>
  </div>
</template>
