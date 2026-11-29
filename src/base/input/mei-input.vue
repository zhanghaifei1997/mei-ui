<script lang="ts">
/**
 * Ported from BoardUI `components/base/input/input.tsx` (`Input`, MIT).
 * Figma source: Board UI → Input (node 3665:1849).
 *
 * The opinionated composition: MeiTextField → MeiLabel → MeiInputBase →
 * MeiHintText, or MeiFieldError for `errorMessage` while the field is invalid.
 *
 *   <MeiInput v-model="email" type="email" label="Email" placeholder="you@team.com"
 *             :leading-icon="RiMailLine" is-required hint="We never share it." />
 *
 * `v-model`, the field-state props (`isRequired`, `isInvalid`, `isDisabled`,
 * `validate`, …) and `size` behave as on MeiTextField. Every other attribute
 * (`type`, `name`, `placeholder`, `autocomplete`, listeners…) lands on the
 * `<input>`; `class` goes to the field's root wrapper, so it is where a width
 * or a `shrink-0` belongs (`class="w-[202px] shrink-0"`), and `fieldClassName`
 * styles the field shell. `label`, `hint` and `errorMessage` can also be
 * filled through the slots of the same name.
 */
export interface InputProps extends Omit<TextFieldProps, 'inputClassName'> {
  label?: string;
  hint?: string;
  /**
   * Shown in place of `hint` while the field is invalid, as the input's
   * error-message reference. A string, or a function of the validation result
   * (e.g. the browser's own message under native validation).
   */
  errorMessage?: string | ((validation: { value: string }) => string);
  /** Show an info icon next to the label. */
  tooltip?: boolean | string;
  placeholder?: string;
  /** Direction of the editable value, independent of the label and adornments.
   *  Email, URL and telephone inputs default to LTR inside RTL forms. */
  inputDir?: 'ltr' | 'rtl' | 'auto';
  leadingIcon?: IconComponent;
  trailingIcon?: IconComponent;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import type { IconComponent } from '@/icons/create-icon';
import { FIELD_DEFAULTS } from '@/aria/field-props';
import MeiTextField from './mei-text-field.vue';
import MeiLabel from './mei-label.vue';
import MeiInputBase from './mei-input-base.vue';
import MeiHintText from './mei-hint-text.vue';
import MeiFieldError from './mei-field-error.vue';
import { hintTextClassName } from './input-styles';
import type { TextFieldRenderState, TextFieldProps } from './mei-text-field.vue';

defineOptions({ name: 'MeiInput', inheritAttrs: false });

const props = withDefaults(defineProps<InputProps>(), FIELD_DEFAULTS);
const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [value: string];
}>();
const slots = defineSlots<{
  label?: () => unknown;
  hint?: () => unknown;
  errorMessage?: (props: { validation: { value: string } }) => unknown;
  leadingAddon?: () => unknown;
  trailingAddon?: () => unknown;
}>();
const attrs = useAttrs();
const baseRef = ref<InstanceType<typeof MeiInputBase> | null>(null);

const hasSlot = (name: 'label' | 'hint' | 'errorMessage') => Boolean(slots[name]);

const textFieldProps = computed(() => ({
  id: attrs.id as string | undefined,
  modelValue: props.modelValue,
  defaultValue: props.defaultValue,
  isDisabled: props.isDisabled,
  isReadOnly: props.isReadOnly,
  isRequired: props.isRequired,
  isInvalid: props.isInvalid,
  validationState: props.validationState,
  validate: props.validate,
  validationBehavior: props.validationBehavior,
  size: props.size,
  fieldClassName: props.fieldClassName,
  // Don't clobber an explicit aria-label; fall back to the placeholder
  // only for unlabelled fields that don't provide one.
  'aria-label': (attrs['aria-label'] as string | undefined) ?? (!hasSlot('label') && !props.label ? props.placeholder : undefined),
}));

const hasLabel = computed(() => hasSlot('label') || Boolean(props.label));
const hasHint = computed(() => hasSlot('hint') || Boolean(props.hint));
const hasErrorMessage = computed(() => hasSlot('errorMessage') || props.errorMessage != null);

/** Everything the editable element needs. `class` is not among them: it sizes and styles the whole field, as upstream's `className` on TextField. */
const inputAttrs = computed(() => {
  const { 'aria-label': _label, class: _class, ...rest } = attrs;
  return rest;
});

const LTR_TYPES = new Set(['email', 'url', 'tel']);
const inputDir = computed(() => {
  if (props.inputDir) return props.inputDir;
  const type = attrs.type as string | undefined;
  return type && LTR_TYPES.has(type) ? 'ltr' : undefined;
});

const errorText = computed(() => {
  const message = props.errorMessage;
  if (typeof message === 'function') return message({ value: props.modelValue ?? '' });
  return message ?? '';
});

const onUpdate = (value: string) => emit('update:modelValue', value);
const onChange = (value: string) => emit('change', value);

// The raw `<input>`, for callers that used upstream's `ref` prop
const input = computed(() => baseRef.value?.input ?? null);
const group = computed(() => baseRef.value?.group ?? null);
defineExpose({ input, group });
</script>

<template>
  <MeiTextField v-bind="textFieldProps" :class="attrs.class as string | undefined" @update:model-value="onUpdate" @change="onChange">
    <template #default="{ isRequired, isInvalid }: TextFieldRenderState">
      <MeiLabel v-if="hasLabel" :is-required="isRequired" :is-invalid="isInvalid" :tooltip="props.tooltip">
        <slot name="label">{{ props.label }}</slot>
      </MeiLabel>
      <MeiInputBase
        ref="baseRef"
        v-bind="inputAttrs"
        :name="props.name"
        :dir="inputDir"
        :placeholder="props.placeholder"
        :leading-icon="props.leadingIcon"
        :trailing-icon="props.trailingIcon"
        :auto-focus="props.autoFocus"
      >
        <template v-if="slots.leadingAddon" #leadingAddon><slot name="leadingAddon" /></template>
        <template v-if="slots.trailingAddon" #trailingAddon><slot name="trailingAddon" /></template>
      </MeiInputBase>
      <MeiFieldError v-if="isInvalid && hasErrorMessage" :class="hintTextClassName(true)">
        <slot name="errorMessage" :validation="{ value: props.modelValue ?? '' }">{{ errorText }}</slot>
      </MeiFieldError>
      <MeiHintText v-else-if="hasHint" :is-invalid="isInvalid"><slot name="hint">{{ props.hint }}</slot></MeiHintText>
    </template>
  </MeiTextField>
</template>
