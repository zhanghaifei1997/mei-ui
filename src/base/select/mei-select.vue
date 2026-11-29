<script lang="ts">
/**
 * Ported from BoardUI `components/base/select/select.tsx` (MIT).
 * Figma source: Board UI → dashboard 1 dropdown triggers ("All prices" filter
 * node 3731:3208, table status dropdown node 3731:3264).
 *
 * Select with a button trigger styled 1:1 with Figma: white surface, 1px
 * border/button/default, shadow/xs, radius/2lg, Body 1/Medium label, and the
 * 16px chevron glyph in text/secondary.
 *
 * The open list shares the BoardUI menu recipe with Dropdown (surface,
 * shadow/dropdown, 150ms fade/scale/blur motion, row hover and selected
 * surface) in one of two densities:
 *   compact      (default) a 14px panel at 4px padding over px-2 py-1.5 rows,
 *                as wide as the trigger (or its longest row)
 *   comfortable  the roomy menu: a 266px radius/2xl panel at 8px padding
 *
 * A long list scrolls under the progressive top blur, and opens with its
 * selected row centred. Item content is free-form: pass a StatusDot + text.
 *
 *   <MeiSelect v-model="status" label="状态" placeholder="请选择…">
 *     <MeiSelectItem id="active">活跃</MeiSelectItem>
 *     <MeiSelectItem id="invited">已邀请</MeiSelectItem>
 *   </MeiSelect>
 *
 * Without a `label`, name the select with `aria-label`. `selectedKey` /
 * `defaultSelectedKey` / `onChange(key)` are React Aria's spelling of
 * `v-model` / `defaultSelectedKey` / `@change`.
 */
export interface SelectProps {
  /** Controlled selected key (`v-model`). `undefined` keeps it uncontrolled. */
  modelValue?: ListKey;
  /** React Aria spelling of the controlled value. */
  selectedKey?: ListKey;
  defaultSelectedKey?: ListKey;
  onChange?: (key: ListKey) => void;
  /** Visible label above the trigger; wired as the select's accessible name. */
  label?: string;
  /** Submits the selected key with a form. */
  name?: string;
  /** Shown until something is selected. */
  placeholder?: string;
  /** Root width (default hugs content). */
  className?: string;
  triggerClassName?: string;
  /** Classes for the open list (e.g. to constrain its width). */
  popoverClassName?: string;
  /** `md` (default) or `sm` for compact/dense contexts. */
  size?: SelectSize;
  /** The open list's density. Default `compact`. */
  variant?: SelectVariant;
  isOpen?: boolean;
  /** Controlled open state (`v-model:open`). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isDisabled?: boolean;
  isRequired?: boolean;
  /** Accessible name when there is no `label`. */
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, toRef, useAttrs, useId, watch } from 'vue';
import { useOverlayTriggerState, type OverlayTriggerState } from '@/aria/overlay-state';
import { provideFloatingAnchor } from '@/aria/island';
import { useDismissOnOutsidePress, useTriggerToggle } from '@/utils/dismiss';
import { cx } from '@/utils/cx';
import MeiFloatingPanel from '@/aria/floating/mei-floating-panel.vue';
import MeiScrollFade from '@/foundations/scroll-fade/mei-scroll-fade.vue';
import { useScrollFade } from '@/foundations/scroll-fade/use-scroll-fade';
import { ChevronDownSmall } from '@/foundations/icons/chevrons';
import {
  MENU_ITEM_COMPACT,
  MENU_ITEMS_CONTAINER,
  MENU_POPOVER_COMPACT,
  MENU_POPOVER_SURFACE,
  MENU_POPOVER_WIDTH,
} from '@/base/dropdown/menu-styles';
import { provideSelect, SELECT_DEFAULTS, useSelectedKey } from './select-context';
import type { SelectSize, SelectVariant } from './select-context';
import type { ListKey } from '@/aria/listbox/list-navigation';

defineOptions({ name: 'MeiSelect', inheritAttrs: false });

const props = withDefaults(defineProps<SelectProps>(), SELECT_DEFAULTS);
const emit = defineEmits<{
  'update:modelValue': [key: ListKey];
  change: [key: ListKey];
  'update:isOpen': [value: boolean];
  'update:open': [value: boolean];
}>();
const attrs = useAttrs();
const slots = defineSlots<{ default?: () => unknown; value?: (props: { selectedKey: ListKey | undefined; text: string }) => unknown }>();

const labelId = useId();
const triggerId = useId();
const listId = useId();

const selectedKey = useSelectedKey(props, (key) => {
  emit('update:modelValue', key);
  emit('change', key);
});

const state: OverlayTriggerState = useOverlayTriggerState({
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

const context = provideSelect({
  isOpen: state.isOpen,
  size: toRef(props, 'size'),
  variant: toRef(props, 'variant'),
  selectedKey,
  onSelect: (key) => {
    selectedKey.value = key;
    state.close();
  },
});

const trigger = provideFloatingAnchor(shallowRef<HTMLElement | null>(null));
const panel = shallowRef<HTMLElement | null>(null);
const listEl = shallowRef<HTMLElement | null>(null);
const panelRef = ref<InstanceType<typeof MeiFloatingPanel> | null>(null);
const fade = useScrollFade();

// The list is non-modal (no scroll lock), so outside-press dismissal lives here
useDismissOnOutsidePress(
  state.isOpen,
  () => state.close(),
  [trigger, panel],
);
// Pressing the trigger while open closes the list instead of reopening it
const allowOpenChange = useTriggerToggle(state.isOpen, trigger);
const setOpen = (next: boolean) => {
  if (next && !allowOpenChange(next)) return;
  state.isOpen.value = next;
};

watch(
  () => panelRef.value?.floating ?? null,
  (element) => {
    panel.value = element;
  },
  { flush: 'post' },
);

// Focus goes back to the trigger when the list closes while focus was inside it
watch(state.isOpen, (open, wasOpen) => {
  if (!open && wasOpen && trigger.value && trigger.value !== document.activeElement) {
    if (panel.value?.contains(document.activeElement) || document.activeElement === document.body) {
      trigger.value.focus({ preventScroll: true });
    }
  }
});

// A long list opens with its selected row centred (a year list opens on the
// chosen year, not on its first).
watch(state.isOpen, async (open) => {
  if (!open) return;
  fade.reset();
  context.list.activeKey.value = selectedKey.value ?? context.list.enabled.value[0]?.key ?? null;
  await nextTick();
  const list = listEl.value;
  const selected = list?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]');
  if (!list || !selected || list.scrollHeight <= list.clientHeight) return;
  // Layout offsets, not client rects: the panel is still scaled while it enters.
  const top = selected.offsetTop - list.offsetTop;
  list.scrollTop = top - (list.clientHeight - selected.offsetHeight) / 2;
});

const compact = computed(() => props.variant === 'compact');

const rootClasses = computed(() => cx('group flex flex-col', props.label ? 'gap-1' : undefined, props.className));
const labelClasses = 'flex cursor-default items-center gap-0.5 text-body-medium text-text-primary';

const triggerClasses = computed(() =>
  cx(
    'flex w-full cursor-pointer items-center justify-between rounded-2lg',
    'border border-border-button-default bg-background-primary-default shadow-xs',
    'text-text-primary',
    'transition-[background-color,border-color,box-shadow,padding,font-size] duration-200 ease',
    'hover:bg-background-primary-hover hover:border-border-button-hover',
    'outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus-ring',
    'disabled:cursor-not-allowed disabled:bg-background-primary-disabled disabled:text-text-tertiary disabled:shadow-none',
    props.size === 'sm' ? 'gap-1 px-[7px] py-1 text-body-2-medium' : 'gap-1.5 px-2.5 py-2 text-body-medium',
    props.triggerClassName,
  ),
);
const valueClasses = computed(() => cx('flex min-w-0 items-center truncate', props.size === 'sm' ? 'gap-1' : 'gap-[5px]'));
const chevronClasses = computed(() =>
  cx('shrink-0 text-text-secondary transition-transform duration-200 ease', props.size === 'sm' ? 'size-3.5' : 'size-4', state.isOpen.value && 'rotate-180'),
);
const popoverClasses = computed(() =>
  cx(
    MENU_POPOVER_SURFACE,
    'flex flex-col',
    // Compact: as wide as the trigger, or as its longest row. Comfortable:
    // listbox rows already space themselves 4px apart, so the surface sits a
    // touch tighter than the action-menu Dropdown.
    compact.value ? [MENU_POPOVER_COMPACT, 'w-max min-w-(--trigger-width)'] : [MENU_POPOVER_WIDTH, 'p-2'],
    props.popoverClassName,
  ),
);
const listClasses = computed(() =>
  cx(
    MENU_ITEMS_CONTAINER,
    'min-h-0 overflow-y-auto overscroll-contain scroll-pt-6',
    // Six rows and half of the seventh, so a longer list reads as one that scrolls
    props.variant === 'comfortable' ? 'max-h-[240px]' : props.size === 'sm' ? 'max-h-[219px]' : 'max-h-[232px]',
  ),
);

/** What the trigger shows: the selected row's text, or the placeholder. */
const selectedOption = computed(() => {
  const key = selectedKey.value;
  if (key === undefined) return undefined;
  return context.list.options.value.find((option) => option.key === key);
});
const displayText = computed(() => selectedOption.value?.textValue || props.placeholder || '');
const valuePlaceholderId = useId();
const labelledBy = computed(() => {
  const ids = [props.label ? labelId : undefined, selectedOption.value ? undefined : props.placeholder ? valuePlaceholderId : undefined].filter(Boolean);
  return ids.length ? ids.join(' ') : undefined;
});

/* Keyboard: the trigger keeps focus while the list is open and the highlight
   moves through it (aria-activedescendant), as with React Aria's Select. */
const onTriggerKeydown = (event: KeyboardEvent) => {
  if (props.isDisabled) return;
  const list = context.list;
  if (!state.isOpen.value) {
    if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) {
      event.preventDefault();
      setOpen(true);
    }
    return;
  }
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      list.navigate('next');
      list.scrollActiveIntoView();
      break;
    case 'ArrowUp':
      event.preventDefault();
      list.navigate('prev');
      list.scrollActiveIntoView();
      break;
    case 'Home':
      event.preventDefault();
      list.navigate('first');
      list.scrollActiveIntoView();
      break;
    case 'End':
      event.preventDefault();
      list.navigate('last');
      list.scrollActiveIntoView();
      break;
    case 'Enter':
    case ' ':
      event.preventDefault();
      if (list.activeKey.value !== null) context.select(list.activeKey.value);
      break;
    case 'Escape':
      event.preventDefault();
      state.close();
      break;
    case 'Tab':
      state.close();
      break;
    default:
      // Type to jump to a row: a single printable character, without modifiers
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        list.typeahead(event.key);
        list.scrollActiveIntoView();
      }
  }
};
</script>

<template>
  <div :class="rootClasses">
    <label v-if="props.label" :id="labelId" :for="triggerId" data-label="true" :class="labelClasses">
      {{ props.label }}
      <span v-if="props.isRequired" aria-hidden="true" class="text-body-medium text-text-error-primary">*</span>
    </label>
    <button
      :id="triggerId"
      ref="trigger"
      v-bind="{ ...attrs, class: undefined }"
      type="button"
      :class="triggerClasses"
      :disabled="props.isDisabled"
      aria-haspopup="listbox"
      :aria-expanded="state.isOpen.value"
      :aria-controls="listId"
      :aria-labelledby="labelledBy"
      :aria-label="props.label ? undefined : props.ariaLabel"
      :aria-required="props.isRequired || undefined"
      @click="setOpen(!state.isOpen.value)"
      @keydown="onTriggerKeydown"
    >
      <span :class="valueClasses">
        <slot name="value" :selected-key="selectedKey" :text="selectedOption?.textValue ?? ''">
          <span v-if="selectedOption">{{ selectedOption.textValue }}</span>
          <span v-else :id="valuePlaceholderId">{{ displayText }}</span>
        </slot>
      </span>
      <ChevronDownSmall :class="chevronClasses" />
    </button>
    <!-- The list stays mounted (hidden) while closed: its rows are what the
         trigger reads the selected text from, so a closed select still shows
         what is selected. -->
    <MeiFloatingPanel
      ref="panelRef"
      :open="state.isOpen.value"
      placement="bottom start"
      :offset="4"
      :exit-ms="150"
      :id="listId"
      keep-mounted
      :class="popoverClasses"
      @dismiss="state.close()"
    >
      <div class="relative flex min-h-0 flex-col">
        <div
          ref="listEl"
          role="listbox"
          tabindex="-1"
          :aria-activedescendant="context.list.activeId.value"
          :aria-labelledby="props.label ? labelId : undefined"
          :aria-label="props.label ? undefined : props.ariaLabel"
          :class="listClasses"
          @scroll="fade.onScroll"
        >
          <slot />
        </div>
        <MeiScrollFade :progress="fade.progress.value" />
      </div>
    </MeiFloatingPanel>
    <input v-if="props.name" type="hidden" :name="props.name" :value="selectedKey ?? ''" />
  </div>
</template>
