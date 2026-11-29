<script lang="ts">
/** Ported from BoardUI `components/base/input/label.tsx` (MIT).
 *
 * Field label. Inside a field it wires itself to the editable element:
 * `for` points at the input and the input is named by it (`aria-labelledby`).
 *
 * Visuals come from Figma: Inter Medium 14/20 in text/primary, 2px gap between
 * label + required asterisk + info icon, asterisk in text/error/primary, info
 * icon 16×16 in foreground/icon/quaternary.
 *
 *   <MeiLabel is-required tooltip>Email</MeiLabel>
 */
export interface LabelProps {
  /** Show the red asterisk. Defaults to the field's `isRequired` inside a field. */
  isRequired?: boolean;
  /** Reserved for invalid-aware styling once the design needs it. */
  isInvalid?: boolean;
  /** Show the info icon next to the label. */
  tooltip?: boolean | string;
}
</script>

<script setup lang="ts">
import { computed, onScopeDispose, useAttrs, useId } from 'vue';
import { cx } from '@/utils/cx';
import { useTextField } from '@/aria/field';
import { RiInformationFill } from '@/icons/generated/index';

defineOptions({ name: 'MeiLabel', inheritAttrs: false });

const props = defineProps<LabelProps>();
const attrs = useAttrs();
const field = useTextField();
const labelId = useId();

// Register as soon as setup runs, so the input is named on first render too
if (field) {
  field.labelId.value = labelId;
  onScopeDispose(() => {
    if (field.labelId.value === labelId) field.labelId.value = undefined;
  });
}

const required = computed(() => props.isRequired ?? field?.isRequired.value ?? false);
const classes = computed(() =>
  cx('flex cursor-default items-center gap-0.5', 'text-body-medium text-text-primary', attrs.class as string | undefined),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <label :id="labelId" :for="field?.inputId" data-label="true" v-bind="restAttrs" :class="classes">
    <slot />
    <span v-if="required" aria-hidden="true" class="text-body-medium text-text-error-primary">*</span>
    <RiInformationFill v-if="props.tooltip" class="size-4 shrink-0 text-foreground-icon-quaternary" aria-hidden="true" />
  </label>
</template>
