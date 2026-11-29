<script lang="ts">
/**
 * Ported from BoardUI `components/base/input-otp/input-otp.tsx` (MIT).
 *
 * One-time-code input: one box per digit, side by side.
 *
 *   <MeiInputOtp v-model="code" :length="6" @complete="submit" />
 *   <MeiInputOtp :length="6" :group-every="3" is-invalid aria-label="验证码" />
 *
 * The awkward part of an OTP field is that it looks like N inputs but behaves
 * like one value, and the two views have to stay in step in every direction:
 *
 *   type      fills a box and advances
 *   Backspace clears the box, or steps back when the box is already empty
 *   arrows    move between boxes without changing anything
 *   paste     distributes across the boxes from wherever the caret is
 *   autofill  the OS hands the whole code to the first box at once
 *
 * That last one is why every box carries `autocomplete="one-time-code"` and
 * why the input handler accepts more than a single character: iOS and Chrome
 * both deliver the full code into whichever box has focus, and a field that
 * only accepts one character silently drops five digits of it.
 *
 * Digits are monospace so the boxes stay optically even — in a proportional
 * face a `1` is visibly narrower than a `8`, which makes a row of fixed boxes
 * look mis-set even when it is perfectly aligned.
 */
export interface InputOtpProps {
  /** Number of digit boxes. Default 6. */
  length?: number;
  /** Controlled value (`v-model`). Longer strings are truncated to `length`. */
  modelValue?: string;
  /** React Aria spelling of the controlled value. */
  value?: string;
  defaultValue?: string;
  isDisabled?: boolean;
  isInvalid?: boolean;
  /** Renders a gap between groups, e.g. `3` gives 000 000. */
  groupEvery?: number;
  /** Accessible name of the group. Default "One-time code". */
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs, useId } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiInputOtp', inheritAttrs: false });

const props = withDefaults(defineProps<InputOtpProps>(), {
  length: 6,
  modelValue: undefined,
  value: undefined,
  isDisabled: false,
  isInvalid: false,
  ariaLabel: '验证码',
});
const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [value: string];
  complete: [value: string];
}>();
const attrs = useAttrs();
const groupId = useId();

const DIGITS_ONLY = /\D/g;

const boxes = ref<(HTMLInputElement | null)[]>([]);
const internal = ref((props.defaultValue ?? '').replace(DIGITS_ONLY, '').slice(0, props.length));

const controlled = computed(() => props.modelValue !== undefined || props.value !== undefined);
const code = computed(() =>
  (controlled.value ? (props.modelValue ?? props.value ?? '') : internal.value).replace(DIGITS_ONLY, '').slice(0, props.length),
);

const commit = (next: string) => {
  const clean = next.replace(DIGITS_ONLY, '').slice(0, props.length);
  if (!controlled.value) internal.value = clean;
  emit('update:modelValue', clean);
  emit('change', clean);
  if (clean.length === props.length) emit('complete', clean);
};

const focusBox = (index: number) => {
  const target = boxes.value[Math.max(0, Math.min(index, props.length - 1))];
  target?.focus();
  target?.select();
};

/** Writes `digits` starting at `index`, which covers typing and autofill. */
const writeFrom = (index: number, digits: string) => {
  const clean = digits.replace(DIGITS_ONLY, '');
  if (clean === '') return;

  const chars = code.value.padEnd(props.length, ' ').split('');
  for (let offset = 0; offset < clean.length && index + offset < props.length; offset += 1) {
    chars[index + offset] = clean[offset] ?? ' ';
  }
  commit(chars.join('').trimEnd());
  focusBox(index + clean.length);
};

const onKeyDown = (event: KeyboardEvent, index: number) => {
  if (event.key === 'Backspace') {
    event.preventDefault();
    if (code.value[index]) {
      // Clear in place; the caret only steps back on an already-empty box,
      // which is what makes holding Backspace feel right.
      const chars = code.value.padEnd(props.length, ' ').split('');
      chars[index] = ' ';
      commit(chars.join('').trimEnd());
      return;
    }
    const chars = code.value.padEnd(props.length, ' ').split('');
    chars[Math.max(0, index - 1)] = ' ';
    commit(chars.join('').trimEnd());
    focusBox(index - 1);
    return;
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    focusBox(index - 1);
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    focusBox(index + 1);
  }
};

const onInput = (event: Event, index: number) => {
  const element = event.target as HTMLInputElement;
  writeFrom(index, element.value);
  // A rejected character (not a digit) leaves the DOM value out of step with the model
  const shown = code.value[index] ?? '';
  if (element.value !== shown) element.value = shown;
};

const onPaste = (event: ClipboardEvent, index: number) => {
  event.preventDefault();
  writeFrom(index, event.clipboardData?.getData('text') ?? '');
};

const boxClasses = computed(() =>
  cx(
    'size-12 rounded-2lg text-center font-mono text-title-3-medium tabular-nums',
    'bg-background-primary-default text-text-primary',
    'border border-border-button-default shadow-xs',
    'transition-[background-color,border-color,box-shadow] duration-150 ease outline-none',
    'hover:border-border-button-hover',
    'focus-visible:border-border-focus-ring focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    // Red edge as well as the tint
    props.isInvalid && 'border-border-error-default bg-background-tertiary-error text-foreground-icon-error hover:border-border-error-default',
    props.isDisabled && 'cursor-not-allowed bg-background-primary-disabled text-text-tertiary shadow-none',
  ),
);

const classes = computed(() => cx('flex items-center gap-2', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const setBox = (index: number, element: unknown) => {
  boxes.value[index] = element instanceof HTMLInputElement ? element : null;
};
</script>

<template>
  <!-- No `aria-invalid` here: `group` does not support it. Each box carries its
       own, which is where a screen reader looks anyway. -->
  <div v-bind="restAttrs" role="group" dir="ltr" :aria-label="props.ariaLabel" :class="classes">
    <div
      v-for="(_, index) in props.length"
      :key="index"
      :class="cx('flex items-center', props.groupEvery !== undefined && index > 0 && index % props.groupEvery === 0 && 'ms-3')"
    >
      <input
        :ref="(element) => setBox(index, element)"
        :id="`${groupId}-${index}`"
        type="text"
        inputmode="numeric"
        autocomplete="one-time-code"
        :maxlength="props.length"
        :disabled="props.isDisabled"
        :aria-label="`第 ${index + 1} 位，共 ${props.length} 位`"
        :aria-invalid="props.isInvalid || undefined"
        :value="code[index] ?? ''"
        :class="boxClasses"
        @input="onInput($event, index)"
        @keydown="onKeyDown($event, index)"
        @paste="onPaste($event, index)"
        @focus="($event.target as HTMLInputElement).select()"
      />
    </div>
  </div>
</template>
