<script lang="ts">
/**
 * Ported from BoardUI `components/base/number-field/number-field.tsx` (MIT).
 *
 * Number field — a number typed or stepped: seats, a price, a percentage,
 * a weight.
 *
 *   <MeiNumberField v-model="seats" label="座位数" :min-value="1" :max-value="50" />
 *   <MeiNumberField v-model="price" label="价格" :format-options="{ style: 'currency', currency: 'CNY' }" />
 *
 * Input's field (surface, hover and focus rings, invalid and disabled states,
 * two sizes) with minus and plus steppers at its end. The value is formatted
 * and parsed for the locale (currency, percent and unit styles through
 * `formatOptions`), stays within `minValue` and `maxValue` on blur, and the
 * steppers switch off at either limit. Up and Down step it, Home and End jump
 * to the limits, the scroll wheel steps it while it has focus (`isWheelDisabled`
 * turns that off), and holding a stepper repeats it.
 *
 * `v-model` is a number, or `null` while the field is empty. Every other
 * attribute lands on the `<input>`; `class` styles it. `label` and `hint` can
 * also be filled through the slots of the same name.
 */
export interface NumberFieldProps {
  /** Controlled value (`v-model`); `null` is an empty field. */
  modelValue?: number | null;
  /** React Aria spelling of the controlled value. */
  value?: number | null;
  defaultValue?: number;
  minValue?: number;
  maxValue?: number;
  step?: number;
  formatOptions?: Intl.NumberFormatOptions;
  locale?: string;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  /** Mark the field invalid. `undefined` leaves it valid. */
  isInvalid?: boolean;
  /** Legacy alias of `isInvalid`. */
  validationState?: 'valid' | 'invalid';
  /** Turn the scroll-wheel stepping off. */
  isWheelDisabled?: boolean;
  name?: string;
  label?: string;
  hint?: string;
  /** Show an info icon next to the label. */
  tooltip?: boolean | string;
  placeholder?: string;
  /** 36px (default) or 32px. */
  size?: InputSize;
  leadingIcon?: IconComponent;
  /** Hide the minus and plus buttons; the keys still step the value. */
  hideSteppers?: boolean;
  /** Classes on the field shell. */
  fieldClassName?: string;
}

const STEPPER = [
  'flex shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground-icon-secondary outline-none',
  'transition-colors duration-150 ease-out hover:bg-background-tertiary-hover hover:text-text-primary',
  'data-[pressed]:bg-background-tertiary-hover data-[focus-visible]:ring-2 data-[focus-visible]:ring-border-focus-ring',
  'data-[disabled]:cursor-not-allowed data-[disabled]:text-input-disabled-text data-[disabled]:hover:bg-transparent',
].join(' ');
</script>

<script setup lang="ts">
import { computed, ref, useAttrs, useId } from 'vue';
import { NumberFieldDecrement, NumberFieldIncrement, NumberFieldInput, NumberFieldRoot } from 'reka-ui';
import { RiAddLine, RiInformationFill, RiSubtractLine } from '@/icons/generated/index';
import type { IconComponent } from '@/icons/create-icon';
import { useHover } from '@/aria/hover';
import { useDirection } from '@/foundations/direction/direction';
import { cx } from '@/utils/cx';
import MeiHintText from '@/base/input/mei-hint-text.vue';
import { inputFieldClassName, inputStyles } from '@/base/input/input-styles';
import type { InputSize } from '@/base/input/input-styles';

defineOptions({ name: 'MeiNumberField', inheritAttrs: false });

const props = withDefaults(defineProps<NumberFieldProps>(), {
  modelValue: undefined,
  value: undefined,
  isDisabled: false,
  isReadOnly: false,
  isRequired: false,
  // `undefined` rather than Vue's Boolean `false`: "not set" means valid either way here
  isInvalid: undefined,
  isWheelDisabled: false,
  size: 'medium',
  hideSteppers: false,
});
const emit = defineEmits<{
  'update:modelValue': [value: number | null];
  change: [value: number | null];
}>();
const attrs = useAttrs();
const slots = defineSlots<{ label?: () => unknown; hint?: () => unknown }>();

const inputId = useId();
const labelId = useId();
const shellRef = ref<HTMLElement | null>(null);
const isFocusWithin = ref(false);
const { isHovered } = useHover(shellRef);
const direction = useDirection();

const isInvalid = computed(() => (props.validationState ? props.validationState === 'invalid' : (props.isInvalid ?? false)));
const hasLabel = computed(() => Boolean(slots.label) || Boolean(props.label));
const hasHint = computed(() => Boolean(slots.hint) || Boolean(props.hint));

// Reka is controlled whenever a value prop is set — `null` included, which is an
// empty field — and keeps its own state otherwise.
const modelValue = computed(() => (props.modelValue !== undefined ? props.modelValue : props.value));
const onUpdate = (value: number | undefined) => {
  emit('update:modelValue', value ?? null);
  emit('change', value ?? null);
};

const fieldClasses = computed(() =>
  cx(
    inputFieldClassName(
      { isFocusWithin: isFocusWithin.value, isHovered: isHovered.value, isDisabled: props.isDisabled, isInvalid: isInvalid.value },
      props.size,
    ),
    props.fieldClassName,
  ),
);
const rootClasses = computed(() => cx('group flex w-full flex-col items-start gap-1', attrs.class as string | undefined));
const inputClasses = computed(() =>
  cx(
    inputStyles.input,
    direction.value === 'rtl' ? 'pr-1 text-right' : 'pl-1 text-left',
    'tabular-nums',
    attrs.class as string | undefined,
  ),
);
const stepperClasses = computed(() => cx(STEPPER, props.size === 'small' ? 'size-5' : 'size-6'));

/** Everything the editable element needs; `class` styles the input, as upstream. */
const inputAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
// Don't clobber an explicit aria-label; fall back to the placeholder only for unlabelled fields
const inputLabel = computed(() => (attrs['aria-label'] as string | undefined) ?? (!hasLabel.value ? props.placeholder : undefined));

const onFocusout = (event: FocusEvent) => {
  if (event.relatedTarget && (event.currentTarget as HTMLElement).contains(event.relatedTarget as Node)) return;
  isFocusWithin.value = false;
};
</script>

<template>
  <NumberFieldRoot
    :id="inputId"
    :class="rootClasses"
    :model-value="modelValue"
    :default-value="props.defaultValue"
    :min="props.minValue"
    :max="props.maxValue"
    :step="props.step"
    :format-options="props.formatOptions"
    :locale="props.locale"
    :disabled="props.isDisabled"
    :readonly="props.isReadOnly"
    :required="props.isRequired"
    :name="props.name"
    :disable-wheel-change="props.isWheelDisabled"
    @update:model-value="onUpdate"
  >
    <label
      v-if="hasLabel"
      :id="labelId"
      :for="inputId"
      data-label="true"
      class="flex cursor-default items-center gap-0.5 text-body-medium text-text-primary"
    >
      <slot name="label">{{ props.label }}</slot>
      <span v-if="props.isRequired" aria-hidden="true" class="text-body-medium text-text-error-primary">*</span>
      <RiInformationFill v-if="props.tooltip" class="size-4 shrink-0 text-foreground-icon-quaternary" aria-hidden="true" />
    </label>
    <div
      ref="shellRef"
      role="presentation"
      :class="fieldClasses"
      @focusin="isFocusWithin = true"
      @focusout="onFocusout"
    >
      <div :class="inputStyles.content">
        <div :class="inputStyles.leftSection">
          <component :is="props.leadingIcon" v-if="props.leadingIcon" :class="inputStyles.icon" aria-hidden="true" />
          <NumberFieldInput
            v-bind="inputAttrs"
            :class="inputClasses"
            :placeholder="props.placeholder"
            :aria-labelledby="hasLabel ? labelId : undefined"
            :aria-label="inputLabel"
            :aria-invalid="isInvalid || undefined"
          />
        </div>
        <span v-if="!props.hideSteppers" class="-my-1 -me-1 flex shrink-0 items-center gap-0.5">
          <NumberFieldDecrement aria-label="减少" :class="stepperClasses"><RiSubtractLine aria-hidden="true" class="size-4" /></NumberFieldDecrement>
          <NumberFieldIncrement aria-label="增加" :class="stepperClasses"><RiAddLine aria-hidden="true" class="size-4" /></NumberFieldIncrement>
        </span>
      </div>
    </div>
    <MeiHintText v-if="hasHint" :is-invalid="isInvalid"><slot name="hint">{{ props.hint }}</slot></MeiHintText>
  </NumberFieldRoot>
</template>
