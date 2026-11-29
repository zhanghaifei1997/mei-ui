<script lang="ts">
/** Ported from BoardUI `components/base/input/hint-text.tsx` (MIT).
 *
 * Caption text rendered below a field. Inside a field it registers as the
 * input's description (`aria-describedby`); when invalid it becomes the
 * error-message reference instead.
 *
 * Visuals come from Figma: Inter Medium 12/16, letter-spacing 0.15px, color
 * text/secondary (default) or text/error/primary (invalid), 1px top padding.
 */
export interface HintTextProps {
  isInvalid?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onScopeDispose, useAttrs, useId, watchEffect } from 'vue';
import { useTextField } from '@/aria/field';
import { hintTextClassName } from './input-styles';

defineOptions({ name: 'MeiHintText', inheritAttrs: false });

const props = withDefaults(defineProps<HintTextProps>(), { isInvalid: undefined });
const attrs = useAttrs();
const field = useTextField();
const id = useId();

const invalid = computed(() => props.isInvalid ?? field?.isInvalid.value ?? false);
const slotName = computed(() => (invalid.value ? 'errorMessage' : 'description'));

// Register under whichever slot this text occupies, and move if the state flips
if (field) {
  watchEffect(() => {
    if (slotName.value === 'errorMessage') {
      field.errorId.value = id;
      if (field.descriptionId.value === id) field.descriptionId.value = undefined;
    } else {
      field.descriptionId.value = id;
      if (field.errorId.value === id) field.errorId.value = undefined;
    }
  });
  onScopeDispose(() => {
    if (field.descriptionId.value === id) field.descriptionId.value = undefined;
    if (field.errorId.value === id) field.errorId.value = undefined;
  });
}

const classes = computed(() => hintTextClassName(invalid.value, attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <span :id="id" :data-slot="slotName" v-bind="restAttrs" :class="classes"><slot /></span>
</template>
