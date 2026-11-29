<script lang="ts">
/**
 * Ported from BoardUI `components/base/textarea/textarea.tsx` (`TextareaBase`, MIT).
 *
 * The multiline sibling of InputBase: the styled shell around a `<textarea>`.
 * Its ring follows the field's state (hover / focus / disabled / invalid), read
 * from the surrounding MeiTextField, and it takes the field's size and class
 * overrides from MeiTextField's context — so a textarea sitting next to an
 * input in a form lines up to the pixel.
 *
 *   <MeiTextField v-model="bio">
 *     <MeiTextareaBase :rows="4" auto-resize placeholder="介绍一下你自己" />
 *   </MeiTextField>
 *
 * Attributes other than `class` land on the `<textarea>`; `class` styles it.
 */
export interface TextareaBaseProps {
  /** Overrides the field's size. */
  size?: InputSize;
  /** Resting height, in lines. Also the floor when `autoResize` is on. Default 3. */
  rows?: number;
  /** Grow with the content instead of scrolling at `rows`. */
  autoResize?: boolean;
  /** Ceiling for `autoResize`, in lines. Past it the field scrolls. */
  maxRows?: number;
  /** Native resize handle. Ignored (forced `none`) while `autoResize` is on. */
  resize?: TextareaResize;
  /** Classes on the field shell. */
  fieldClassName?: string;
}
</script>

<script setup lang="ts">
import { computed, onMounted, onUpdated, ref, useAttrs, watch } from 'vue';
import { cx } from '@/utils/cx';
import { useHover } from '@/aria/hover';
import { useTextField } from '@/aria/field';
import { useInputContext } from '@/base/input/input-context';
import { TEXTAREA_BASE_DEFAULTS, textareaStyles, TEXTAREA_FALLBACK_LINE_HEIGHT } from './textarea-styles';
import type { TextareaResize } from './textarea-styles';
import type { InputSize } from '@/base/input/input-styles';

defineOptions({ name: 'MeiTextareaBase', inheritAttrs: false });

const props = withDefaults(defineProps<TextareaBaseProps>(), TEXTAREA_BASE_DEFAULTS);
const attrs = useAttrs();
const field = useTextField();
const inputContext = useInputContext();

const groupRef = ref<HTMLElement | null>(null);
const innerRef = ref<HTMLTextAreaElement | null>(null);
const { isHovered } = useHover(groupRef);

if (field) {
  watch(
    innerRef,
    (element) => {
      field?.setInputElement(element ?? null);
    },
    { immediate: true, flush: 'post' },
  );
}

const size = computed<InputSize>(() => props.size ?? inputContext.size.value);

// Measure from zero so the field shrinks back as well as grows. Reading the
// computed line box keeps the floor and ceiling honest when a consumer
// overrides the type scale through `class`.
const fit = () => {
  const element = innerRef.value;
  if (!element) return;
  if (!props.autoResize) {
    element.style.height = '';
    element.style.maxHeight = '';
    element.style.overflowY = '';
    return;
  }
  const line = parseFloat(window.getComputedStyle(element).lineHeight) || TEXTAREA_FALLBACK_LINE_HEIGHT;
  const ceiling = props.maxRows ? props.maxRows * line : Number.POSITIVE_INFINITY;
  element.style.height = '0px';
  const next = Math.max(element.scrollHeight, props.rows * line);
  element.style.height = `${Math.min(next, ceiling)}px`;
  element.style.maxHeight = props.maxRows ? `${ceiling}px` : '';
  element.style.overflowY = next > ceiling ? 'auto' : 'hidden';
};

// On every update, not only on typing: a controlled parent, a form reset or an
// autofill moves the value without an input event on this element.
onMounted(fit);
onUpdated(fit);

const state = computed(() => ({
  isFocusWithin: field?.isFocusWithin.value ?? false,
  isHovered: isHovered.value,
  isDisabled: field?.isDisabled.value ?? false,
  isInvalid: field?.isInvalid.value ?? false,
}));

const fieldClasses = computed(() => {
  const { isFocusWithin, isHovered, isDisabled, isInvalid } = state.value;
  return cx(
    textareaStyles.field,
    textareaStyles.fieldSize[size.value],
    // Hover: idle, no focus, no disabled, no invalid
    isHovered && !isFocusWithin && !isDisabled && !isInvalid && 'ring-border-button-hover',
    // Focus wins over hover
    isFocusWithin && !isDisabled && !isInvalid && 'ring-border-button-active',
    // Disabled
    isDisabled && 'bg-input-disabled-background text-input-disabled-foreground',
    // Invalid
    isInvalid && 'bg-background-tertiary-error text-foreground-icon-error',
    inputContext.fieldClassName.value,
    props.fieldClassName,
  );
});

/** Keys the field manages itself; a consumer's copies would clobber the wiring */
const MANAGED = new Set([
  'id',
  'aria-labelledby',
  'aria-label',
  'aria-describedby',
  'aria-invalid',
  'aria-required',
  'aria-disabled',
  'aria-readonly',
  'required',
]);

const textareaClasses = computed(() =>
  cx(
    textareaStyles.textarea,
    textareaStyles.resize[props.autoResize ? 'none' : props.resize],
    inputContext.inputClassName.value,
    attrs.class as string | undefined,
  ),
);

const inputAttrs = computed(() => {
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || MANAGED.has(key)) continue;
    rest[key] = value;
  }
  return field ? { ...field.inputAria.value, ...rest } : rest;
});

const onInput = (event: Event) => {
  field?.inputHandlers.onInput(event);
  fit();
};
const onInvalid = () => {
  field?.inputHandlers.onInvalid();
};

defineExpose({ textarea: innerRef, group: groupRef });
</script>

<template>
  <div ref="groupRef" role="presentation" :class="fieldClasses">
    <textarea
      ref="innerRef"
      v-bind="inputAttrs"
      :class="textareaClasses"
      :rows="props.rows"
      :value="field?.value.value"
      :disabled="field?.isDisabled.value || undefined"
      :readonly="field?.isReadOnly.value || undefined"
      @input="onInput"
      @invalid="onInvalid"
    />
  </div>
</template>
