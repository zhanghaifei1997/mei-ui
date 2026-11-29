<script lang="ts">
/**
 * Ported from BoardUI `components/base/combobox/combobox.tsx` (MIT).
 *
 * ComboBox — a text field that filters a list as you type: pick an assignee,
 * a country, a timezone. A real listbox: arrow-key navigation, filtering, a
 * check on the selected row.
 *
 *   <MeiCombobox v-model="assignee" label="Assignee" placeholder="Search people">
 *     <MeiComboboxItem id="maya" text-value="Maya Roy">…</MeiComboboxItem>
 *   </MeiCombobox>
 *
 * The field is Input's own shell (same surface, hover and focus rings, invalid
 * and disabled states), with the toggle in its trailing slot. The list is
 * Select's compact dropdown, opened under the whole field at the field's width.
 *
 * `selection-mode="multiple"` is the pick-several variant: every row leads with
 * a checkbox, the list stays open while you pick, and each pick becomes a tag
 * in the field. A tag shows its remove button on hover; Backspace in the empty
 * input removes the last one. Read the picks with `v-model` / `onChange` (an
 * array of keys).
 *
 * React Aria spellings also work: `value` / `defaultValue` / `onChange`,
 * `inputValue` / `defaultInputValue` / `onInputChange`, `isOpen` / `onOpenChange`.
 */
export interface ComboBoxProps extends Omit<FieldProps, 'modelValue' | 'defaultValue' | 'onChange'> {
  /** Controlled value: a key, or an array of keys in multiple mode (`v-model`). */
  modelValue?: ListKey | ListKey[];
  /** React Aria spelling of the controlled value. */
  value?: ListKey | ListKey[];
  defaultValue?: ListKey | ListKey[];
  onChange?: (value: ListKey | ListKey[] | undefined) => void;
  /** Controlled query (`v-model:input-value`). */
  inputValue?: string;
  defaultInputValue?: string;
  onInputChange?: (value: string) => void;
  selectionMode?: ComboBoxSelectionMode;
  label?: string;
  /** Help text under the field; shown in the error colour while invalid. */
  hint?: string;
  placeholder?: string;
  leadingIcon?: IconComponent;
  /** `medium` (default, 36px) or `small` (32px), as Input. Small rows take the smaller type too. */
  size?: InputSize;
  /** Shown in the list when nothing matches. */
  emptyMessage?: string;
  /**
   * Multiple only: one of Chip's colours for the tags, or a function that
   * reads it off the picked row. Tags are neutral pills when omitted or it
   * returns `undefined`.
   */
  tagColor?: ChipColor | ((item: ComboBoxTagItem) => ChipColor | undefined);
  /** Multiple only: names a tag's remove button for assistive technology. */
  removeTagLabel?: (text: string) => string;
  /** Match rows against the query; `null` shows every row (filter them yourself). */
  filter?: ((textValue: string, inputValue: string) => boolean) | null;
  /** Keep typed text that matches no row as the value. Ignored in multiple mode. */
  allowsCustomValue?: boolean;
  /** When the list opens: `input` (default, once something is typed), `focus`, or `manual` (the toggle only). */
  menuTrigger?: 'input' | 'focus' | 'manual';
  /** Classes on the field's root. */
  className?: string;
  /** Classes on the list's popover. */
  popoverClassName?: string;
  isOpen?: boolean;
  /** Controlled open state (`v-model:open`). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}

/** A picked row, as `tagColor`'s function and the `tag` slot see it. */
export type ComboBoxTagItem = { id: ListKey; text: string };
</script>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, toRef, useAttrs, watch } from 'vue';
import { useOverlayTriggerState, type OverlayTriggerState } from '@/aria/overlay-state';
import { useControllable } from '@/aria/controllable';
import { provideFloatingAnchor } from '@/aria/island';
import { useDismissOnOutsidePress, useTriggerToggle } from '@/utils/dismiss';
import { FIELD_DEFAULTS, type FieldProps } from '@/aria/field-props';
import { cx } from '@/utils/cx';
import type { IconComponent } from '@/icons/create-icon';
import type { ListKey } from '@/aria/listbox/list-navigation';
import MeiFloatingPanel from '@/aria/floating/mei-floating-panel.vue';
import MeiScrollFade from '@/foundations/scroll-fade/mei-scroll-fade.vue';
import { useScrollFade } from '@/foundations/scroll-fade/use-scroll-fade';
import { ChevronDownSmall } from '@/foundations/icons/chevrons';
import MeiTextField from '@/base/input/mei-text-field.vue';
import MeiInputBase from '@/base/input/mei-input-base.vue';
import MeiLabel from '@/base/input/mei-label.vue';
import MeiHintText from '@/base/input/mei-hint-text.vue';
import { MENU_ITEM_COMPACT, MENU_ITEMS_CONTAINER, MENU_POPOVER_COMPACT, MENU_POPOVER_SURFACE } from '@/base/dropdown/menu-styles';
import type { ChipColor } from '@/base/badges';
import type { InputSize } from '@/base/input/input-styles';
import { COMBOBOX_DEFAULTS, contains, normalizeKeys, provideComboBox } from './combobox-context';
import type { ComboBoxSelectionMode } from './combobox-context';
import MeiComboboxTagField from './mei-combobox-tag-field.vue';

defineOptions({ name: 'MeiCombobox', inheritAttrs: false });

const props = withDefaults(defineProps<ComboBoxProps>(), {
  ...FIELD_DEFAULTS,
  ...COMBOBOX_DEFAULTS,
  modelValue: undefined,
  value: undefined,
  defaultValue: undefined,
  inputValue: undefined,
  defaultInputValue: undefined,
  filter: undefined,
  tagColor: undefined,
  removeTagLabel: undefined,
});
const emit = defineEmits<{
  'update:modelValue': [value: ListKey | ListKey[] | undefined];
  change: [value: ListKey | ListKey[] | undefined];
  'update:inputValue': [value: string];
  'update:input-value': [value: string];
  'update:isOpen': [value: boolean];
  'update:open': [value: boolean];
}>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const slots = defineSlots<{
  default?: () => unknown;
  /** Multiple only: what a tag shows instead of its row's text (`{ id, text }`). */
  tag?: (props: ComboBoxTagItem) => unknown;
}>();

const isMultiple = computed(() => props.selectionMode === 'multiple');

const selectedKeys = useControllable<ListKey[]>(
  () => normalizeKeys(props.value ?? props.modelValue),
  () => normalizeKeys(props.defaultValue) ?? [],
  (value) => {
    const out = isMultiple.value ? value : value[0];
    emit('update:modelValue', out);
    emit('change', out);
  },
);

const inputValue = useControllable<string>(
  () => props.inputValue,
  () => props.defaultInputValue ?? '',
  (value) => {
    props.onInputChange?.(value);
    emit('update:inputValue', value);
    emit('update:input-value', value);
  },
);

const openState: OverlayTriggerState = useOverlayTriggerState({
  get isOpen() {
    return props.isOpen ?? props.open;
  },
  get defaultOpen() {
    return props.defaultOpen;
  },
  onOpenChange: (value) => {
    props.onOpenChange?.(value);
    emit('update:isOpen', value);
    emit('update:open', value);
  },
});

const isLocked = computed(() => Boolean(props.isDisabled || props.isReadOnly));

/** The filter decides which rows are shown; `null` shows the children as given. */
const matches = (textValue: string) => {
  const query = inputValue.value;
  if (!query) return true;
  if (props.filter === null) return true;
  return props.filter ? props.filter(textValue, query) : contains(textValue, query);
};

const field = shallowRef<HTMLElement | null>(null);
const panel = shallowRef<HTMLElement | null>(null);
const toggleButton = shallowRef<HTMLElement | null>(null);
const listEl = shallowRef<HTMLElement | null>(null);
const panelRef = ref<InstanceType<typeof MeiFloatingPanel> | null>(null);
const baseRef = ref<InstanceType<typeof MeiInputBase> | null>(null);
const fade = useScrollFade();

// The list opens under the whole field, not under the bare input
const anchor = provideFloatingAnchor(shallowRef<HTMLElement | null>(null));

const context = provideComboBox({
  selectionMode: toRef(props, 'selectionMode'),
  size: toRef(props, 'size'),
  isLocked,
  selectedKeys,
  inputValue,
  isOpen: openState.isOpen,
  open: () => setOpen(true),
  close: () => setOpen(false),
  toggle,
  removeTag,
  matches,
});

/** The selected row's text: what the field shows for a pick. */
const textOf = (key: ListKey) => context.list.options.value.find((option) => option.key === key)?.textValue ?? '';

function setOpen(next: boolean) {
  if (next && isLocked.value) return;
  if (next) {
    // Each opening starts the list at the top, so the fade starts hidden, with
    // the picked row (single mode) — or else the first row — highlighted.
    fade.reset();
    void nextTick(() => {
      const picked = isMultiple.value ? undefined : selectedKeys.value[0];
      context.list.setActive(picked ?? null);
      if (context.list.activeKey.value === null) context.list.setActive(context.list.enabled.value[0]?.key ?? null);
    });
  }
  openState.isOpen.value = next;
}

function toggle(key: ListKey) {
  if (isMultiple.value) {
    const picked = selectedKeys.value.includes(key);
    selectedKeys.value = picked ? selectedKeys.value.filter((candidate) => candidate !== key) : [...selectedKeys.value, key];
    // The input is only a search here: it clears after each pick.
    inputValue.value = '';
    return;
  }
  selectedKeys.value = [key];
  inputValue.value = textOf(key);
  setOpen(false);
}

function removeTag(key: ListKey) {
  if (isLocked.value) return;
  selectedKeys.value = selectedKeys.value.filter((candidate) => candidate !== key);
}

useDismissOnOutsidePress(
  openState.isOpen,
  () => setOpen(false),
  [field, panel],
);
// Pressing the toggle while the list is open closes it instead of reopening it
const allowOpenChange = useTriggerToggle(openState.isOpen, toggleButton);

watch(
  () => panelRef.value?.floating ?? null,
  (element) => {
    panel.value = element;
  },
  { flush: 'post' },
);
// The shell reports its element here: the single field's group, or the tag field's root
const tagField = ref<InstanceType<typeof MeiComboboxTagField> | null>(null);
watch(
  () => tagField.value?.root ?? baseRef.value?.group ?? null,
  (element) => {
    field.value = element ?? null;
    anchor.value = element ?? null;
  },
  { flush: 'post' },
);

// Typing opens the list, and the highlight follows the rows that remain
watch(inputValue, async (value) => {
  if (value && props.menuTrigger === 'input' && !openState.isOpen.value) setOpen(true);
  await nextTick();
  await context.list.settle();
});

// Without `allowsCustomValue`, text that picked nothing does not survive the
// close: a closed combobox shows the pick's text, or nothing.
watch(openState.isOpen, (open) => {
  if (open || isMultiple.value || props.allowsCustomValue) return;
  const picked = selectedKeys.value[0];
  if (picked !== undefined) inputValue.value = textOf(picked);
  else inputValue.value = '';
});

/* Keyboard on the input: the list is driven through aria-activedescendant,
   and the caret never leaves the field. */
const onInputKeydown = (event: KeyboardEvent) => {
  const list = context.list;
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      if (!openState.isOpen.value) {
        setOpen(true);
        return;
      }
      list.navigate('next');
      list.scrollActiveIntoView();
      break;
    case 'ArrowUp':
      event.preventDefault();
      if (!openState.isOpen.value) return;
      list.navigate('prev');
      list.scrollActiveIntoView();
      break;
    case 'Home':
    case 'End':
      if (!openState.isOpen.value || event.shiftKey) return;
      event.preventDefault();
      list.navigate(event.key === 'Home' ? 'first' : 'last');
      list.scrollActiveIntoView();
      break;
    case 'Enter':
      if (!openState.isOpen.value || list.activeKey.value === null) return;
      event.preventDefault();
      toggle(list.activeKey.value);
      break;
    case 'Escape':
      if (!openState.isOpen.value) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      break;
    case 'Tab':
      setOpen(false);
      break;
    case 'Backspace':
      // Backspace with nothing typed takes the last tag. Not on key repeat, so
      // holding it to clear the text stops at the tags.
      if (!isMultiple.value || event.repeat || inputValue.value !== '' || isLocked.value) return;
      if (selectedKeys.value.length) removeTag(selectedKeys.value[selectedKeys.value.length - 1]!);
      break;
    default:
  }
};

const onToggleClick = () => {
  if (allowOpenChange(!openState.isOpen.value)) setOpen(!openState.isOpen.value);
};

const listId = context.listId;
const popoverClasses = computed(() =>
  cx(MENU_POPOVER_SURFACE, MENU_POPOVER_COMPACT, 'flex flex-col overflow-hidden p-0', props.popoverClassName),
);
// Six rows and half of the seventh, so a longer list reads as one that
// scrolls. Rows the keyboard scrolls to land clear of the top blur.
const listClasses = cx(MENU_ITEMS_CONTAINER, 'max-h-[236px] min-h-0 scroll-pt-6 scroll-pb-1 overflow-y-auto overscroll-contain p-1');

// The empty message shows once every row is filtered out
const isEmpty = computed(() => context.list.options.value.length === 0 || context.list.enabled.value.length === 0);

/** Attributes the editable element carries: its role, the open state, the highlighted row. */
const inputBindings = computed(() => ({
  role: 'combobox',
  'aria-autocomplete': 'list' as const,
  'aria-expanded': openState.isOpen.value,
  'aria-controls': listId,
  'aria-activedescendant': context.list.activeId.value,
  onKeydown: onInputKeydown,
  onFocus: () => {
    if (props.menuTrigger === 'focus' && !openState.isOpen.value) setOpen(true);
  },
}));

// Everything else the consumer put on the component (id, name, aria-*)
// belongs to the field, as with Input
const fieldProps = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const rootClasses = computed(() => cx('group flex flex-col gap-1', props.className, attrs.class as string | undefined));

const toggleClasses =
  '-m-1 flex shrink-0 cursor-pointer items-center justify-center rounded-md p-1 text-text-secondary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring';
const chevronClasses = computed(() => cx('size-4 transition-transform duration-200 ease', openState.isOpen.value && 'rotate-180'));
</script>

<template>
  <div v-bind="restAttrs" :class="rootClasses">
    <!-- `name` names a hidden input that carries the chosen key (keys, comma-separated) for a plain form submit -->
    <input v-if="props.name" type="hidden" :name="props.name" :value="selectedKeys.join(',')" />
    <MeiTextField
      v-bind="fieldProps"
      :model-value="inputValue"
      :is-disabled="props.isDisabled"
      :is-read-only="props.isReadOnly"
      :is-required="props.isRequired"
      :is-invalid="props.isInvalid"
      :validation-state="props.validationState"
      :validate="props.validate"
      :validation-behavior="props.validationBehavior"
      :size="props.size"
      @update:model-value="(value: string) => (inputValue = value)"
    >
      <template #default="{ isRequired, isInvalid }">
        <MeiLabel v-if="props.label" :is-required="isRequired">{{ props.label }}</MeiLabel>

        <MeiComboboxTagField
          v-if="isMultiple"
          ref="tagField"
          :input-bindings="inputBindings"
          :placeholder="props.placeholder"
          :leading-icon="props.leadingIcon"
          :tag-color="props.tagColor"
          :remove-tag-label="props.removeTagLabel"
        >
          <template v-if="slots.tag" #tag="tagProps"><slot name="tag" v-bind="tagProps" /></template>
          <template #toggle>
            <button ref="toggleButton" type="button" :class="toggleClasses" aria-label="展开或收起列表" @click="onToggleClick">
              <ChevronDownSmall :class="chevronClasses" />
            </button>
          </template>
        </MeiComboboxTagField>

        <MeiInputBase
          v-else
          ref="baseRef"
          v-bind="inputBindings"
          :placeholder="props.placeholder"
          :leading-icon="props.leadingIcon"
          :size="props.size"
        >
          <template #trailingAddon>
            <button ref="toggleButton" type="button" :class="toggleClasses" aria-label="展开或收起列表" @click="onToggleClick">
              <ChevronDownSmall :class="chevronClasses" />
            </button>
          </template>
        </MeiInputBase>

        <MeiHintText v-if="props.hint" :is-invalid="isInvalid">{{ props.hint }}</MeiHintText>
      </template>
    </MeiTextField>

    <MeiFloatingPanel
      ref="panelRef"
      :open="openState.isOpen.value"
      placement="bottom start"
      :offset="4"
      :exit-ms="150"
      :id="listId"
      :class="popoverClasses"
      :style="{ width: 'var(--mei-trigger-width)' }"
      :keep-mounted="isMultiple"
      @dismiss="setOpen(false)"
    >
      <div class="relative flex min-h-0 flex-col">
        <div
          ref="listEl"
          role="listbox"
          tabindex="-1"
          :aria-label="props.label || undefined"
          :aria-activedescendant="context.list.activeId.value"
          :class="listClasses"
          @scroll="fade.onScroll"
        >
          <slot />
          <div v-if="isEmpty" :class="cx(MENU_ITEM_COMPACT, 'text-body-medium text-text-tertiary')">{{ props.emptyMessage }}</div>
        </div>
        <MeiScrollFade :progress="fade.progress.value" />
      </div>
    </MeiFloatingPanel>
  </div>
</template>
