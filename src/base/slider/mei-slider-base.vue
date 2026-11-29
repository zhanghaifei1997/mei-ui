<script lang="ts">
/**
 * Ported from BoardUI `components/base/slider/slider.tsx` (`SliderBase`, MIT).
 * Internal: the shared single and multi-thumb slider presentation.
 *
 * Reka owns the value model, drag behaviour, hidden range inputs, keyboard
 * controls, RTL handling, and collision rules. MeiUI owns the visual track,
 * selected range, thumbs, and exact-value bubbles. Use MeiSlider (one value)
 * or MeiRangeSlider (a minimum and a maximum).
 */
export interface SliderBaseProps {
  /** Controlled values, one per thumb (`v-model`). */
  modelValue?: number[];
  defaultValue?: number[];
  minValue?: number;
  maxValue?: number;
  step?: number;
  /** The minimum permitted steps between multiple thumbs. */
  minStepsBetweenThumbs?: number;
  isDisabled?: boolean;
  /** Optional visible label, associated with every thumb. */
  label?: string;
  /** Show the exact value in a persistent bubble above each thumb. Default `true`. */
  showTooltip?: boolean;
  /** Custom visual formatter for the value bubbles. */
  formatValue?: (value: number, index: number) => string;
  /** `Intl.NumberFormatOptions` for the value bubbles. */
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;
  name?: string;
  /** Accessible name of every thumb. */
  thumbLabels: string[];
}

/** Number of decimals a step carries, so bubbles never show more. */
export function stepDecimals(step: number): number {
  const text = String(step);
  const point = text.indexOf('.');
  return point === -1 ? 0 : text.length - point - 1;
}
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useAttrs, useId } from 'vue';
import { SliderRange, SliderRoot } from 'reka-ui';
import { NumberFormatter } from '@internationalized/number';
import { cx } from '@/utils/cx';
import { useHover } from '@/aria/hover';
import { useLocale } from '@/foundations/direction/direction';
import MeiSliderThumb from './mei-slider-thumb.vue';
import { provideSlider } from './slider-context';

defineOptions({ name: 'MeiSliderBase', inheritAttrs: false });

const props = withDefaults(defineProps<SliderBaseProps>(), {
  modelValue: undefined,
  minValue: 0,
  maxValue: 100,
  step: 1,
  minStepsBetweenThumbs: 0,
  isDisabled: false,
  showTooltip: true,
});
const emit = defineEmits<{
  'update:modelValue': [values: number[]];
  change: [values: number[]];
  valueCommit: [values: number[]];
}>();
const attrs = useAttrs();

const isRange = computed(() => props.thumbLabels.length > 1);
const isDisabled = computed(() => props.isDisabled);

// Reka is controlled whenever `modelValue` is set and keeps its own state
// otherwise; `inner` mirrors that state so the bubbles and the fill can read it.
const initial = () => props.defaultValue ?? props.thumbLabels.map(() => props.minValue);
const inner = ref<number[]>(initial());
const values = computed(() => props.modelValue ?? inner.value);

let trackPress = false;
const draggingIndex = ref<number | null>(null);

const onUpdate = (next: number[] | undefined) => {
  if (!next) return;
  // A press on the track moves the nearest thumb: whichever value changes is the one
  if (trackPress) {
    const index = next.findIndex((value, i) => value !== values.value[i]);
    if (index >= 0) draggingIndex.value = index;
    trackPress = false;
  }
  inner.value = next;
  emit('update:modelValue', next);
  emit('change', next);
};

const endDrag = () => {
  draggingIndex.value = null;
  trackPress = false;
};
onMounted(() => {
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
});
onUnmounted(() => {
  window.removeEventListener('pointerup', endDrag);
  window.removeEventListener('pointercancel', endDrag);
});

const onTrackPointerDown = (event: PointerEvent) => {
  if (props.isDisabled) return;
  const thumb = (event.target as HTMLElement).closest<HTMLElement>('[role="slider"]');
  if (thumb) draggingIndex.value = Number(thumb.dataset.index);
  else trackPress = true;
};

// The bubble's default text: the value as the locale writes it
const contextLocale = useLocale();
const locale = computed(() => props.locale ?? contextLocale.value);
const formatter = computed(
  () => new NumberFormatter(locale.value, { maximumFractionDigits: stepDecimals(props.step), ...props.formatOptions }),
);

provideSlider({
  values,
  draggingIndex,
  thumbLabels: props.thumbLabels,
  isRange: isRange.value,
  isDisabled,
  showTooltip: props.showTooltip,
  formatValue: props.formatValue,
  format: (value) => formatter.value.format(value),
});

const labelId = useId();
const trackRef = ref<HTMLElement | null>(null);
useHover(trackRef);

const rootClasses = computed(() =>
  cx('group flex w-full min-w-0 flex-col gap-2', props.isDisabled && 'cursor-not-allowed opacity-50', attrs.class as string | undefined),
);
const trackClasses = computed(() => cx('relative h-8 w-full touch-none', props.showTooltip && 'mt-8'));
const railClasses =
  'absolute top-1/2 end-0 start-0 h-1.5 -translate-y-1/2 rounded-full bg-background-tertiary-default shadow-[inset_0_1px_1px_rgb(0_0_0/0.06)] transition-colors duration-150 ease data-[hovered]:bg-background-tertiary-hover';
const fillClasses =
  'absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-linear-to-r from-accent-500 to-accent-600 shadow-[inset_0_1px_0_rgb(255_255_255/0.24),0_1px_2px_rgb(4_80_226/0.16)]';

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const rootAttrs = computed(() => ({
  ...restAttrs.value,
  role: 'group',
  'aria-labelledby': props.label != null ? labelId : restAttrs.value['aria-labelledby'],
}));
</script>

<template>
  <SliderRoot
    :class="rootClasses"
    v-bind="rootAttrs"
    :model-value="props.modelValue"
    :default-value="initial()"
    :min="props.minValue"
    :max="props.maxValue"
    :step="props.step"
    :min-steps-between-thumbs="props.minStepsBetweenThumbs"
    :disabled="props.isDisabled"
    :name="props.name"
    @update:model-value="onUpdate"
    @value-commit="(next: number[]) => emit('valueCommit', next)"
  >
    <label v-if="props.label != null" :id="labelId" class="text-body-medium text-text-primary">{{ props.label }}</label>
    <div ref="trackRef" :class="trackClasses" @pointerdown="onTrackPointerDown">
      <span aria-hidden="true" :class="railClasses" />
      <SliderRange :class="fillClasses" />
      <MeiSliderThumb v-for="(_, index) in values" :key="index" :index="index" />
    </div>
  </SliderRoot>
</template>
