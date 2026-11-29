<script lang="ts">
/**
 * Ported from BoardUI `components/base/context-menu/context-menu.tsx` (`ContextMenuItem`, MIT).
 * A row: icon, label, then a check when selected, the shortcut, or a chevron
 * when it opens a submenu (MeiContextMenuSubmenu sets that up itself). The row
 * stays highlighted while its submenu is open.
 *
 *   <MeiContextMenuItem id="rename" :icon="RiEditLine" shortcut="⌘R" @select="rename">Rename</MeiContextMenuItem>
 *   <MeiContextMenuItem id="delete" variant="danger">Delete</MeiContextMenuItem>
 */
export interface ContextMenuItemProps {
  /** The row's id, passed to the menu's `onAction` when it is run. */
  id?: ListKey;
  /** Remix Icon before the label. */
  icon?: IconComponent;
  /** Typeahead text when the label is not a string. */
  textValue?: string;
  /** Keyboard shortcut at the end of the row, e.g. "⌘C". */
  shortcut?: string;
  /** `danger` for destructive actions such as Delete. */
  variant?: 'default' | 'danger';
  isDisabled?: boolean;
  /** Shows the check: for a row that stands for a current choice. */
  selected?: boolean;
  /** Internal: this row opens a submenu (rendered by MeiContextMenuSubmenu). */
  submenu?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { ContextMenuItem, ContextMenuSubTrigger } from 'reka-ui';
import { cx } from '@/utils/cx';
import type { IconComponent } from '@/icons/create-icon';
import { RiArrowRightSLine, RiCheckLine } from '@/icons/generated/index';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { MENU_ITEM } from '@/base/dropdown/menu-styles';

defineOptions({ name: 'MeiContextMenuItem', inheritAttrs: false });

const props = withDefaults(defineProps<ContextMenuItemProps>(), { variant: 'default', isDisabled: false, selected: false, submenu: false });
const emit = defineEmits<{ select: [event: Event] }>();
const attrs = useAttrs();

const classes = computed(() =>
  cx(
    MENU_ITEM,
    'px-2 py-1.5 text-body-medium',
    'data-[highlighted]:bg-dropdown-item-hover-background data-[state=open]:bg-dropdown-item-hover-background',
    'data-[disabled]:cursor-not-allowed data-[disabled]:text-text-disabled',
    props.variant === 'danger' && 'text-text-destructive',
    attrs.class as string | undefined,
  ),
);

const iconClasses = computed(() =>
  cx('size-5 shrink-0', props.variant === 'danger' || props.isDisabled ? 'text-current' : 'text-foreground-icon-secondary'),
);

// Bindings for Reka's row: a submenu trigger has no value of its own
const rowBindings = computed(() => ({
  value: props.submenu ? undefined : props.id,
  disabled: props.isDisabled,
  'text-value': props.textValue,
  onSelect: (event: Event) => emit('select', event),
}));
</script>

<template>
  <component :is="props.submenu ? ContextMenuSubTrigger : ContextMenuItem" v-bind="rowBindings" :class="classes">
    <component :is="props.icon" v-if="props.icon" :class="iconClasses" aria-hidden="true" />
    <span class="min-w-0 flex-1 truncate"><slot /></span>
    <RiCheckLine v-if="props.selected" aria-hidden="true" class="size-4 shrink-0 text-accent-500" />
    <kbd v-if="props.shortcut" class="shrink-0 ps-3 font-sans text-body-regular text-text-tertiary">{{ props.shortcut }}</kbd>
    <RiArrowRightSLine v-if="props.submenu" aria-hidden="true" class="-me-1 size-5 shrink-0 text-foreground-icon-secondary rtl:-scale-x-100" />
  </component>
</template>
