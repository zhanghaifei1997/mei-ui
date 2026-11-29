<script lang="ts">
/**
 * Ported from BoardUI `components/base/search-field/search-field.tsx` (MIT).
 *
 * Search field — a text field for a query: filter a list, search a table,
 * look something up.
 *
 *   <MeiSearchField v-model="query" aria-label="搜索成员" placeholder="搜索" />
 *
 * Input's field (surface, hover and focus rings, invalid and disabled states,
 * two sizes) with a search icon and a small clear button that fades in once
 * there is text. It is a pill by default, like the tables' and the docs
 * sidebar's search; `shape="rounded"` matches Input in a form. `isLoading`
 * turns the icon into Spinner's orbiting light while results load.
 *
 * Escape clears the text, Enter emits `submit`, and the clear button stays out
 * of the tab order, since Escape does its job from the keyboard.
 *
 * `v-model` and the field-state props behave as on MeiTextField; `@clear`
 * fires after the text is cleared (by the button or by Escape). Every other
 * attribute lands on the `<input>`; `class` styles it.
 */
export interface SearchFieldProps extends FieldProps {
  label?: string;
  hint?: string;
  placeholder?: string;
  /** 36px (default) or 32px. */
  size?: InputSize;
  /** `pill` (default) or `rounded`, Input's corners. */
  shape?: 'pill' | 'rounded';
  /** Show Spinner's light in place of the icon while results load. */
  isLoading?: boolean;
  /** Replaces the search icon. */
  icon?: IconComponent;
  /** Accessible name of the clear button. Default "清空搜索". */
  clearLabel?: string;
  /** Classes on the field shell. */
  fieldClassName?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import { RiSearchLine } from '@/icons/generated/index';
import type { IconComponent } from '@/icons/create-icon';
import { FIELD_DEFAULTS, type FieldProps } from '@/aria/field-props';
import MeiTextField from '@/base/input/mei-text-field.vue';
import MeiLabel from '@/base/input/mei-label.vue';
import MeiInputBase from '@/base/input/mei-input-base.vue';
import MeiHintText from '@/base/input/mei-hint-text.vue';
import MeiCloseButton from '@/base/buttons/mei-close-button.vue';
import MeiSpinnerGlyph from '@/base/spinner/mei-spinner-glyph.vue';
import { cx } from '@/utils/cx';
import type { InputSize } from '@/base/input/input-styles';
import type { TextFieldRenderState } from '@/base/input/mei-text-field.vue';

defineOptions({ name: 'MeiSearchField', inheritAttrs: false });

const props = withDefaults(defineProps<SearchFieldProps>(), {
  ...FIELD_DEFAULTS,
  size: 'medium',
  shape: 'pill',
  isLoading: false,
  clearLabel: '清空搜索',
});
const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [value: string];
  clear: [];
  submit: [value: string];
}>();
const slots = defineSlots<{ label?: () => unknown; hint?: () => unknown }>();
const attrs = useAttrs();
const baseRef = ref<InstanceType<typeof MeiInputBase> | null>(null);

const hasSlot = (name: 'label' | 'hint') => Boolean(slots[name]);

// The text field is always driven from here, so clearing can write the value.
// Uncontrolled fields keep it in `inner`; controlled ones read the prop.
const inner = ref(props.defaultValue ?? '');
const current = computed(() => props.modelValue ?? inner.value);
const isEmpty = computed(() => current.value.length === 0);

const textFieldProps = computed(() => ({
  id: attrs.id as string | undefined,
  modelValue: current.value,
  isDisabled: props.isDisabled,
  isReadOnly: props.isReadOnly,
  isRequired: props.isRequired,
  isInvalid: props.isInvalid,
  validationState: props.validationState,
  validate: props.validate,
  validationBehavior: props.validationBehavior,
  size: props.size,
  fieldClassName: props.fieldClassName,
  'aria-label': (attrs['aria-label'] as string | undefined) ?? (!hasSlot('label') && !props.label ? props.placeholder : undefined),
}));

const hasLabel = computed(() => hasSlot('label') || Boolean(props.label));
const hasHint = computed(() => hasSlot('hint') || Boolean(props.hint));

/** Everything the editable element needs; `class` styles the input, as upstream. */
const inputAttrs = computed(() => {
  const { 'aria-label': _label, ...rest } = attrs;
  return { type: 'search', ...rest };
});

const shellClasses = computed(() => cx(props.shape === 'pill' && 'rounded-full', props.fieldClassName));
const iconClasses = computed(() =>
  cx('absolute inset-0 size-5 transition-[opacity,scale] duration-200 ease-out', props.isLoading && 'scale-75 opacity-0'),
);
const lightClasses = computed(() =>
  cx(
    'absolute inset-0 flex items-center justify-center transition-[opacity,scale] duration-200 ease-out',
    // Hidden, the light stays mounted for the fade but stops turning.
    !props.isLoading && 'scale-75 opacity-0 [&_*]:[animation-play-state:paused]',
  ),
);

const onUpdate = (value: string) => emit('update:modelValue', value);
const onChange = (value: string) => {
  inner.value = value;
  emit('change', value);
};

const change = (next: string) => {
  inner.value = next;
  emit('update:modelValue', next);
  emit('change', next);
};

const clear = () => {
  change('');
  emit('clear');
  // Keep focus in the input while the pointer clears it.
  baseRef.value?.input?.focus();
};

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && !isEmpty.value) {
    event.preventDefault();
    event.stopPropagation();
    clear();
  } else if (event.key === 'Enter') {
    emit('submit', current.value);
  }
};

// The raw `<input>`, for callers that used upstream's ref
const input = computed(() => baseRef.value?.input ?? null);
const group = computed(() => baseRef.value?.group ?? null);
defineExpose({ input, group, clear });
</script>

<template>
  <MeiTextField v-bind="textFieldProps" @update:model-value="onUpdate" @change="onChange">
    <template #default="{ isRequired, isDisabled, isInvalid }: TextFieldRenderState">
      <MeiLabel v-if="hasLabel" :is-required="isRequired" :is-invalid="isInvalid">
        <slot name="label">{{ props.label }}</slot>
      </MeiLabel>
      <MeiInputBase
        ref="baseRef"
        v-bind="inputAttrs"
        :name="props.name"
        :size="props.size"
        :placeholder="props.placeholder"
        :field-class-name="shellClasses"
        :auto-focus="props.autoFocus"
        class="[&::-webkit-search-cancel-button]:hidden"
        @keydown="onKeydown"
      >
        <template #leadingAddon>
          <!-- The icon and the light share one 20px box and cross-fade. -->
          <span aria-hidden="true" class="relative ms-1 size-5 shrink-0">
            <component :is="props.icon ?? RiSearchLine" :class="iconClasses" />
            <span :class="lightClasses"><MeiSpinnerGlyph size="sm" /></span>
          </span>
        </template>
        <template #trailingAddon>
          <MeiCloseButton
            size="2xs"
            :aria-label="props.clearLabel"
            :aria-hidden="isEmpty || undefined"
            :tabindex="-1"
            :disabled="isDisabled"
            :class="cx('me-0.5 bg-background-tertiary-hover transition-[opacity,scale,color] duration-150 ease-out', isEmpty || isDisabled ? 'pointer-events-none scale-50 opacity-0' : 'scale-100 opacity-100')"
            @mousedown.prevent
            @click="clear"
          />
        </template>
      </MeiInputBase>
      <MeiHintText v-if="hasHint" :is-invalid="isInvalid"><slot name="hint">{{ props.hint }}</slot></MeiHintText>
    </template>
  </MeiTextField>
</template>
