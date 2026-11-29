<script lang="ts">
/**
 * Ported from BoardUI `components/base/slider/slider.tsx` (`RangeSlider`, MIT).
 * A two-thumb slider for selecting a minimum and a maximum value.
 *
 *   <MeiRangeSlider v-model="range" label="价格" :min-value="0" :max-value="500" :step="10" />
 *
 * `v-model` is `[min, max]`. The thumbs cannot cross; `minStepsBetweenThumbs`
 * keeps them apart.
 */
export interface RangeSliderProps extends Omit<SliderBaseProps, 'thumbLabels'> {
  /** Controlled `[min, max]` (`v-model`). */
  modelValue?: number[];
  /** Accessible names of the lower and upper thumbs. Default ["最小值", "最大值"]. */
  thumbLabels?: [string, string];
}
</script>

<script setup lang="ts">
import MeiSliderBase from './mei-slider-base.vue';
import type { SliderBaseProps } from './mei-slider-base.vue';

defineOptions({ name: 'MeiRangeSlider', inheritAttrs: false });

// `showTooltip` defaults to `undefined`, not Vue's Boolean `false`: "not set" has to reach
// the base, whose default is `true`.
const props = withDefaults(defineProps<RangeSliderProps>(), {
  modelValue: undefined,
  thumbLabels: () => ['最小值', '最大值'],
  showTooltip: undefined,
});
const emit = defineEmits<{
  'update:modelValue': [values: number[]];
  change: [values: number[]];
  valueCommit: [values: number[]];
}>();
</script>

<template>
  <MeiSliderBase
    v-bind="$attrs"
    :model-value="props.modelValue"
    :default-value="props.defaultValue"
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
    :thumb-labels="props.thumbLabels"
    @update:model-value="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
    @value-commit="emit('valueCommit', $event)"
  />
</template>
