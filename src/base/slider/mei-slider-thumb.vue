<script lang="ts">
/**
 * Ported from BoardUI `components/base/slider/slider.tsx` (`AriaSliderThumb`, MIT).
 * Internal: one thumb of MeiSliderBase — Reka's slider thumb (drag, keyboard,
 * RTL, `role="slider"`) dressed with BoardUI's thumb, dot and value bubble.
 */
export interface SliderThumbProps {
  index: number;
}
</script>

<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { SliderThumb } from 'reka-ui';
import { unwrapElement } from '@/aria/trigger-slot';
import { useFocusRing } from '@/aria/focus';
import { useHover } from '@/aria/hover';
import { cx } from '@/utils/cx';
import { useSlider } from './slider-context';

defineOptions({ name: 'MeiSliderThumb', inheritAttrs: false });

const props = defineProps<SliderThumbProps>();
const slider = useSlider();

const thumbRef = shallowRef<{ $el?: unknown } | null>(null);
const element = computed(() => unwrapElement(thumbRef.value));
const { isHovered } = useHover(element);
// The hook also puts `data-focus-visible` on the thumb, which the ring classes read
const { isFocused } = useFocusRing(element, { within: false });

const value = computed(() => slider.values.value[props.index] ?? 0);
const dragging = computed(() => slider.draggingIndex.value === props.index);
const disabled = computed(() => slider.isDisabled.value);
// Hover styles only while the thumb is idle: dragging keeps its own
const hover = computed(() => isHovered.value && !dragging.value && !disabled.value);
const active = computed(() => dragging.value || isFocused.value);

const valueLabel = computed(() =>
  slider.formatValue ? slider.formatValue(value.value, props.index) : slider.format(value.value),
);
const label = computed(() => slider.thumbLabels[props.index] ?? (slider.isRange ? `数值 ${props.index + 1}` : '数值'));

const classes = computed(() =>
  cx(
    // Reka positions the thumb (`position: absolute`, inline-start offset and a
    // horizontal translate); the vertical centring is done with `top` + margin,
    // which does not fight that transform.
    'top-1/2 -mt-2.5 size-5 rounded-full border border-border-button-default outline-none',
    'flex items-center justify-center bg-control-indicator-background',
    'shadow-[0_2px_4px_rgb(0_0_0/0.10),inset_0_1px_0_rgb(255_255_255/0.8)]',
    'transition-[scale,box-shadow,border-color] duration-150 ease',
    'data-[hover]:scale-105 data-[hover]:border-border-button-hover',
    'data-[dragging]:z-20 data-[dragging]:scale-110 data-[dragging]:border-accent-500 data-[dragging]:shadow-[0_3px_8px_color-mix(in_srgb,var(--color-accent-600)_22%,transparent)]',
    'data-[focus-visible]:ring-2 data-[focus-visible]:ring-border-focus-ring data-[focus-visible]:ring-offset-2',
    disabled.value ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing',
  ),
);
const bubbleClasses = computed(() =>
  cx(
    'pointer-events-none absolute bottom-[calc(100%+9px)] left-1/2 -translate-x-1/2',
    'flex h-7 min-w-8 items-center justify-center rounded-lg border border-border-button-default',
    'bg-background-primary-default px-2 text-caption-1-medium whitespace-nowrap text-text-primary shadow-xs',
    'transition-[translate,box-shadow] duration-150 ease',
    active.value && '-translate-y-0.5 shadow-dropdown',
  ),
);
const dotClasses = computed(() =>
  cx(
    'size-2 rounded-full bg-linear-to-b from-accent-500 to-accent-600',
    'shadow-[inset_0_1px_0_rgb(255_255_255/0.24)] transition-[filter] duration-150 ease',
    active.value && 'brightness-110',
  ),
);
</script>

<template>
  <SliderThumb
    ref="thumbRef"
    :class="classes"
    :data-index="props.index"
    :data-hover="hover || undefined"
    :data-dragging="dragging || undefined"
    :aria-label="label"
    :aria-valuetext="valueLabel"
  >
    <span v-if="slider.showTooltip" aria-hidden="true" :class="bubbleClasses">
      {{ valueLabel }}
      <span
        aria-hidden="true"
        class="absolute -bottom-[4.5px] left-1/2 size-2 -translate-x-1/2 rotate-45 border-r border-b border-border-button-default bg-background-primary-default"
      />
    </span>
    <span aria-hidden="true" :class="dotClasses" />
  </SliderThumb>
</template>
