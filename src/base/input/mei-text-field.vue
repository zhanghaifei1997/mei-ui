<script lang="ts">
/**
 * Ported from BoardUI `components/base/input/input.tsx` (`TextField`, MIT).
 *
 * The bare field: wires label, editable element and hint together (ids,
 * `aria-*`, shared value, validation) and carries the shell's size and class
 * overrides down to InputBase. MeiInput is the opinionated composition most
 * consumers use; reach for MeiTextField to lay the editable part out yourself.
 *
 *   <MeiTextField v-model="value" is-required>
 *     <template #default="{ isInvalid }">
 *       <MeiLabel>Email</MeiLabel>
 *       <MeiInputBase type="email" />
 *     </template>
 *   </MeiTextField>
 */
export interface TextFieldProps extends FieldProps {
  size?: InputSize;
  /** Classes on the field shell. */
  fieldClassName?: string;
  /** Classes on the editable element. */
  inputClassName?: string;
}

export interface TextFieldRenderState {
  isRequired: boolean;
  isInvalid: boolean;
  isDisabled: boolean;
  isReadOnly: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { provideTextField, type TextFieldContextValue } from '@/aria/field';
import { FIELD_DEFAULTS, type FieldProps } from '@/aria/field-props';
import { provideInputContext } from './input-context';
import type { InputSize } from './input-styles';

defineOptions({ name: 'MeiTextField', inheritAttrs: false });

const props = withDefaults(defineProps<TextFieldProps>(), { size: 'medium', ...FIELD_DEFAULTS });
const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [value: string];
}>();
const slots = defineSlots<{ default?: (state: TextFieldRenderState) => unknown }>();
const attrs = useAttrs();

const field: TextFieldContextValue = provideTextField(props, attrs, (value) => {
  emit('update:modelValue', value);
  emit('change', value);
});

provideInputContext({
  size: computed(() => props.size),
  fieldClassName: computed(() => props.fieldClassName),
  inputClassName: computed(() => props.inputClassName),
});

const classes = computed(() => cx('group flex h-max w-full flex-col items-start gap-1', attrs.class as string | undefined));

// Getters keep the slot's reads reactive without re-passing a new object each render
const state = {
  get isRequired() {
    return field.isRequired.value;
  },
  get isInvalid() {
    return field.isInvalid.value;
  },
  get isDisabled() {
    return field.isDisabled.value;
  },
  get isReadOnly() {
    return field.isReadOnly.value;
  },
};
</script>

<template>
  <div
    :class="classes"
    :data-input-size="props.size"
    :data-required="field.isRequired.value || undefined"
    :data-invalid="field.isInvalid.value || undefined"
    :data-disabled="field.isDisabled.value || undefined"
    :data-readonly="field.isReadOnly.value || undefined"
    @focusin="field.rootHandlers.onFocusin"
    @focusout="field.rootHandlers.onFocusout"
  >
    <slot :is-required="state.isRequired" :is-invalid="state.isInvalid" :is-disabled="state.isDisabled" :is-read-only="state.isReadOnly" />
  </div>
</template>
