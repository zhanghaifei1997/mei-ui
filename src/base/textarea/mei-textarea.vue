<script lang="ts">
/**
 * Ported from BoardUI `components/base/textarea/textarea.tsx` (`Textarea`, MIT).
 *
 * Multiline sibling of MeiInput — same field plumbing, same shell, same tokens.
 * The opinionated composition: MeiTextField → MeiLabel → MeiTextareaBase →
 * MeiHintText (+ optional character counter).
 *
 *   <MeiTextarea v-model="bio" label="简介" placeholder="介绍一下你自己" :max-length="280" show-count />
 *   <MeiTextarea v-model="note" :rows="3" auto-resize :max-rows="8" resize="none" />
 *
 * What a textarea adds over the single-line field:
 *   - `rows` sets the resting height (3 lines by default)
 *   - `autoResize` grows the field a line at a time up to `maxRows`, then scrolls
 *   - `resize` exposes the native grab handle, off when `autoResize` is on
 *   - `showCount` pairs with `maxLength` for the counter settings pages want
 *
 * `v-model`, the field-state props and `size` behave as on MeiTextField. Every
 * other attribute lands on the `<textarea>`; `class` styles it. `label` and
 * `hint` can also be filled through the slots of the same name.
 */
export interface TextareaProps extends Omit<TextFieldProps, 'inputClassName'> {
  label?: string;
  hint?: string;
  /** Show an info icon next to the label. */
  tooltip?: boolean | string;
  placeholder?: string;
  /** Hard character limit, enforced by the browser. */
  maxLength?: number;
  /** Show the character counter under the field (`12/280` with `maxLength`). */
  showCount?: boolean;
  /** Resting height, in lines. Also the floor when `autoResize` is on. Default 3. */
  rows?: number;
  /** Grow with the content instead of scrolling at `rows`. */
  autoResize?: boolean;
  /** Ceiling for `autoResize`, in lines. Past it the field scrolls. */
  maxRows?: number;
  /** Native resize handle. Ignored (forced `none`) while `autoResize` is on. Default `vertical`. */
  resize?: TextareaResize;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { FIELD_DEFAULTS } from '@/aria/field-props';
import MeiTextField from '@/base/input/mei-text-field.vue';
import MeiLabel from '@/base/input/mei-label.vue';
import MeiHintText from '@/base/input/mei-hint-text.vue';
import MeiTextareaBase from './mei-textarea-base.vue';
import { TEXTAREA_BASE_DEFAULTS, textareaStyles } from './textarea-styles';
import type { TextareaResize } from './textarea-styles';
import type { TextFieldRenderState, TextFieldProps } from '@/base/input/mei-text-field.vue';

defineOptions({ name: 'MeiTextarea', inheritAttrs: false });

const props = withDefaults(defineProps<TextareaProps>(), { ...FIELD_DEFAULTS, ...TEXTAREA_BASE_DEFAULTS, showCount: false });
const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [value: string];
}>();
const slots = defineSlots<{ label?: () => unknown; hint?: () => unknown }>();
const attrs = useAttrs();
const baseRef = ref<InstanceType<typeof MeiTextareaBase> | null>(null);

const hasSlot = (name: 'label' | 'hint') => Boolean(slots[name]);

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

/** Everything the editable element needs; `class` styles the textarea, as upstream. */
const inputAttrs = computed(() => {
  const { 'aria-label': _label, ...rest } = attrs;
  return rest;
});

// The counter needs the value. Controlled fields read straight from the prop;
// uncontrolled ones keep the length here so a keystroke updates the counter.
const typedLength = ref((props.defaultValue ?? '').length);
const count = computed(() => (props.modelValue !== undefined ? props.modelValue.length : typedLength.value));

const onUpdate = (value: string) => emit('update:modelValue', value);
const onChange = (value: string) => {
  if (props.modelValue === undefined) typedLength.value = value.length;
  emit('change', value);
};

// The raw `<textarea>`, for callers that used upstream's `ref` / `groupRef` props
const input = computed(() => baseRef.value?.textarea ?? null);
const group = computed(() => baseRef.value?.group ?? null);
defineExpose({ input, group });
</script>

<template>
  <MeiTextField v-bind="textFieldProps" @update:model-value="onUpdate" @change="onChange">
    <template #default="{ isRequired, isInvalid }: TextFieldRenderState">
      <MeiLabel v-if="hasLabel" :is-required="isRequired" :is-invalid="isInvalid" :tooltip="props.tooltip">
        <slot name="label">{{ props.label }}</slot>
      </MeiLabel>
      <MeiTextareaBase
        ref="baseRef"
        v-bind="inputAttrs"
        :name="props.name"
        :placeholder="props.placeholder"
        :rows="props.rows"
        :auto-resize="props.autoResize"
        :max-rows="props.maxRows"
        :resize="props.resize"
        :maxlength="props.maxLength"
      />
      <div v-if="hasHint || props.showCount" :class="textareaStyles.footer">
        <MeiHintText v-if="hasHint" :is-invalid="isInvalid"><slot name="hint">{{ props.hint }}</slot></MeiHintText>
        <span v-if="props.showCount" :class="cx(textareaStyles.count, isInvalid && 'text-text-error-primary')">
          {{ props.maxLength ? `${count}/${props.maxLength}` : count }}
        </span>
      </div>
    </template>
  </MeiTextField>
</template>
