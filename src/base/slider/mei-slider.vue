<script lang="ts">
/**
 * Ported from BoardUI `components/base/slider/slider.tsx` (`Slider`, MIT).
 * A single-value slider with an exact-value bubble above the thumb.
 *
 *   <MeiSlider v-model="volume" label="音量" :min-value="0" :max-value="100" />
 *   <MeiSlider v-model="opacity" thumb-label="不透明度" :step="0.1" :format-options="{ style: 'percent' }" />
 *
 * Reka owns the value model, drag behaviour, the hidden range input, keyboard
 * controls and RTL handling; MeiUI owns the visual track, fill, thumb and
 * bubble. Arrow keys step, Page Up / Down and Shift step ten at a time, Home
 * and End jump to the limits.
 *
 * `v-model` is a number. `class` styles the root; `label` names every thumb.
 */
export interface SliderProps extends Omit<SliderBaseProps, 'modelValue' | 'defaultValue' | 'thumbLabels'> {
  /** Controlled value (`v-model`). */
  modelValue?: number;
  defaultValue?: number;
  /** Accessible name of the thumb. Default "数值". */
  thumbLabel?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import MeiSliderBase from './mei-slider-base.vue';
import type { SliderBaseProps } from './mei-slider-base.vue';

defineOptions({ name: 'MeiSlider', inheritAttrs: false });

// `showTooltip` defaults to `undefined`, not Vue's Boolean `false`: "not set" has to reach
// the base, whose default is `true`.
const props = withDefaults(defineProps<SliderProps>(), { modelValue: undefined, thumbLabel: '数值', showTooltip: undefined });
const emit = defineEmits<{
  'update:modelValue': [value: number];
  change: [value: number];
  valueCommit: [value: number];
}>();

// One number in, one thumb out: the shared base works on a list of values
const toArray = (value: number | undefined) => (value === undefined ? undefined : [value]);
const first = (values: number[]) => values[0] ?? 0;
const thumbLabels = computed(() => [props.thumbLabel]);
</script>

<template>
  <MeiSliderBase
    v-bind="$attrs"
    :model-value="toArray(props.modelValue)"
    :default-value="toArray(props.defaultValue)"
    :min-value="props.minValue"
    :max-value="props.maxValue"
    :step="props.step"
    :min-steps-between-thumbs="props.minStepsBetweenThumbs"
    :is-disabled="props.isDisabled"
    :label="props.label"
    :show-tooltip="props.showTooltip"
    :format-value="props.formatValue"
    :format-options="props.formatOptions"
    :locale="props.locale"
    :name="props.name"
    :thumb-labels="thumbLabels"
    @update:model-value="emit('update:modelValue', first($event))"
    @change="emit('change', first($event))"
    @value-commit="emit('valueCommit', first($event))"
  />
</template>
