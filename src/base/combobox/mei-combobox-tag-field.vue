<script lang="ts">
/**
 * Ported from BoardUI `components/base/combobox/combobox.tsx` (`TagField`, MIT).
 *
 * The multiple variant's field: Input's shell, grown to wrap a tag per pick
 * ahead of the input. Tags are 24px, so the shell's padding drops to keep an
 * empty or one-line field at Input's own height. Internal to MeiCombobox.
 */
export interface TagFieldProps {
  /** Attributes the editable element carries (role, aria-*, handlers), from the combobox. */
  inputBindings: Record<string, unknown>;
  placeholder?: string;
  leadingIcon?: IconComponent;
  /** The tags' colour: one of Chip's colours, or a function that reads it off the picked row. */
  tagColor?: ChipColor | ((item: ComboBoxTagItem) => ChipColor | undefined);
  removeTagLabel?: (text: string) => string;
}
</script>

<script setup lang="ts">
import { computed, inject, ref, watch, type ComputedRef } from 'vue';
import { cx } from '@/utils/cx';
import { useHover } from '@/aria/hover';
import { useTextField } from '@/aria/field';
import { useInputContext } from '@/base/input/input-context';
import { inputElementClassName, inputFieldClassName } from '@/base/input/input-styles';
import type { IconComponent } from '@/icons/create-icon';
import type { ChipColor } from '@/base/badges';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { ComboBoxContextKey } from './combobox-context';
import type { ComboBoxTagItem } from './mei-combobox.vue';
import MeiComboboxTag from './mei-combobox-tag.vue';

defineOptions({ name: 'MeiComboboxTagField' });

const props = defineProps<TagFieldProps>();
const slots = defineSlots<{ toggle?: () => unknown; tag?: (props: ComboBoxTagItem) => unknown }>();

const combo = inject(ComboBoxContextKey, null);
const field = useTextField();
if (!combo || !field) throw new Error('MeiComboboxTagField must be inside a MeiCombobox');
const inputContext = useInputContext();

const root = ref<HTMLElement | null>(null);
const input = ref<HTMLInputElement | null>(null);
const { isHovered } = useHover(root);
watch(
  input,
  (element) => {
    field?.setInputElement(element ?? null);
  },
  { flush: 'post' },
);
defineExpose({ root });

/* The tags to render for a selection: its rows in the order they were
   picked, plus any just removed, which stay in place until their exit has played. */
interface PresentTag {
  key: ListKey;
  /** What the tag last held; a tag on its way out shows this. */
  text: string;
  isLeaving: boolean;
}

const textOf = (key: ListKey) => combo.list.options.value.find((option) => option.key === key)?.textValue ?? '';

const tags = ref<PresentTag[]>([]);
// Reconciled when the set of picked keys changes
watch(
  () => combo.selectedKeys.value.slice(),
  (selected) => {
    const present = tags.value.filter((tag) => !tag.isLeaving);
    const picked = new Set(selected);
    if (present.length === selected.length && present.every((tag) => picked.has(tag.key))) return;
    const known = new Set(tags.value.map((tag) => tag.key));
    tags.value = [
      ...tags.value.map((tag) => ({ ...tag, isLeaving: !picked.has(tag.key) })),
      ...selected.filter((key) => !known.has(key)).map((key) => ({ key, text: textOf(key), isLeaving: false })),
    ];
  },
  { immediate: true },
);

const onExited = (key: ListKey) => {
  tags.value = tags.value.filter((tag) => !(tag.key === key && tag.isLeaving));
};

const hasTags = computed(() => tags.value.length > 0);
const locked = computed(() => combo.isLocked.value);

const size = computed(() => combo.size.value);
const fieldClasses = computed(() =>
  cx(
    inputFieldClassName(
      {
        isFocusWithin: field.isFocusWithin.value,
        isHovered: isHovered.value,
        isDisabled: field.isDisabled.value,
        isInvalid: field.isInvalid.value,
      },
      size.value,
    ),
    'cursor-text items-start gap-2',
    size.value === 'small' ? 'h-auto min-h-8 py-1' : 'py-1.5',
    field.isDisabled.value && 'cursor-not-allowed',
  ),
);

// The gaps between and after tags are the field too: a press there goes to
// the input rather than nowhere.
const onShellMouseDown = (event: MouseEvent) => {
  const target = event.target as Element | null;
  if (target instanceof Element && target.closest('input, button')) return;
  event.preventDefault();
  input.value?.focus();
};

const inputClasses = computed(() =>
  cx(inputElementClassName, 'h-6 min-w-12 text-start', hasTags.value || !props.leadingIcon ? 'ps-1' : 'ps-0'),
);
const inputAttrs = computed(() => ({ ...field.inputAria.value, ...props.inputBindings }));

const removeLabel = (text: string) => (props.removeTagLabel ? props.removeTagLabel(text) : `移除 ${text}`);

/** What a tag shows: its row as it is now, or what it last held on the way out. */
const textFor = (tag: PresentTag) => (tag.isLeaving ? tag.text : textOf(tag.key) || tag.text);
const itemOf = (tag: PresentTag): ComboBoxTagItem => ({ id: tag.key, text: textFor(tag) });
const colorOf = (tag: PresentTag) => (typeof props.tagColor === 'function' ? props.tagColor(itemOf(tag)) : props.tagColor);
</script>

<template>
  <div ref="root" role="presentation" :class="fieldClasses" @mousedown="onShellMouseDown">
    <div class="flex min-w-0 flex-1 items-start gap-1.5">
      <component :is="props.leadingIcon" v-if="props.leadingIcon" class="my-0.5 size-5 shrink-0" aria-hidden="true" />
      <div class="flex min-w-0 flex-1 flex-wrap items-center gap-1">
        <!-- A tag still selected shows its row as it is now; one on its way
             out shows what it last held. -->
        <MeiComboboxTag
          v-for="tag in tags"
          :key="tag.key"
          :tag-key="tag.key"
          :is-leaving="tag.isLeaving"
          @exited="onExited"
          :remove-label="removeLabel(textFor(tag))"
          :color="colorOf(tag)"
          :is-disabled="field.isDisabled.value"
          :on-remove="locked || tag.isLeaving ? undefined : (key: ListKey) => combo.removeTag(key)"
        >
          <slot name="tag" :id="tag.key" :text="textFor(tag)">
            <span class="truncate">{{ textFor(tag) }}</span>
          </slot>
        </MeiComboboxTag>
        <input
          ref="input"
          type="text"
          v-bind="inputAttrs"
          :placeholder="hasTags ? undefined : props.placeholder"
          :disabled="field.isDisabled.value || undefined"
          :readonly="field.isReadOnly.value || undefined"
          :class="inputClasses"
        />
      </div>
    </div>
    <!-- The picks as one phrase, which the input is described by. -->
    <span class="sr-only">{{ tags.filter((tag) => !tag.isLeaving).map((tag) => textOf(tag.key) || tag.text).join(', ') }}</span>
    <div class="flex h-6 shrink-0 items-center"><slot name="toggle" /></div>
  </div>
</template>
