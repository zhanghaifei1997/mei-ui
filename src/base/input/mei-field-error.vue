<script lang="ts">
/**
 * The Vue counterpart of React Aria's `FieldError`: renders only while the
 * surrounding field is invalid, as the input's `aria-errormessage`. Outside a
 * field it renders whenever `isInvalid` is set.
 *
 *   <MeiInput v-model="email" is-invalid #errorMessage="The email is required" />
 *   <MeiFieldError>Something is wrong</MeiFieldError>
 */
export interface FieldErrorProps {
  /** Force the invalid state when used outside a field. */
  isInvalid?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onScopeDispose, useAttrs, useId } from 'vue';
import { useTextField } from '@/aria/field';
import { hintTextClassName } from './input-styles';

defineOptions({ name: 'MeiFieldError', inheritAttrs: false });

const props = withDefaults(defineProps<FieldErrorProps>(), { isInvalid: undefined });
const attrs = useAttrs();
const field = useTextField();
const id = useId();

const invalid = computed(() => props.isInvalid ?? field?.isInvalid.value ?? false);

if (field) {
  field.errorId.value = id;
  onScopeDispose(() => {
    if (field.errorId.value === id) field.errorId.value = undefined;
  });
}

const classes = computed(() => hintTextClassName(true, attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <span v-if="invalid" :id="id" data-slot="errorMessage" v-bind="restAttrs" :class="classes">
    <slot :validation-errors="[]" />
  </span>
</template>
