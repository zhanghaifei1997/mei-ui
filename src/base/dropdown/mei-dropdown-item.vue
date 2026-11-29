<script lang="ts">
/**
 * Ported from BoardUI `components/base/dropdown/dropdown.tsx` (`DropdownGroup`, `DropdownItem`,
 * `DropdownDivider`, MIT).
 *
 *   <MeiDropdownGroup label="Add">…rows…</MeiDropdownGroup>
 *   <MeiDropdownItem :selected="model === name" @select="…">…row content…</MeiDropdownItem>
 *   <MeiDropdownDivider />
 */
export interface DropdownItemProps {
  /** Highlights the row like the hover state (current selection). */
  selected?: boolean;
  /** Close the menu after the row is selected. Default true. */
  closeOnSelect?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { useDropdown, useDropdownVariant } from './dropdown-context';
import { MENU_DIVIDER_COMPACT, MENU_ITEM, MENU_ITEM_ACTIVE, MENU_ITEM_COMPACT, MENU_ITEM_INTERACTIVE } from './menu-styles';

defineOptions({ name: 'MeiDropdownItem', inheritAttrs: false });

const props = withDefaults(defineProps<DropdownItemProps>(), { selected: false, closeOnSelect: true });
const emit = defineEmits<{ select: [event: MouseEvent] }>();
const attrs = useAttrs();
const dropdown = useDropdown();
const compact = useDropdownVariant() === 'compact';

const onSelect = (event: MouseEvent) => {
  emit('select', event);
  if (props.closeOnSelect && !event.defaultPrevented) dropdown?.setOpen(false);
};

const classes = computed(() =>
  cx(MENU_ITEM, compact && MENU_ITEM_COMPACT, props.selected ? MENU_ITEM_ACTIVE : MENU_ITEM_INTERACTIVE, attrs.class as string | undefined),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <button
    v-bind="{ type: 'button', ...restAttrs }"
    :aria-pressed="props.selected || undefined"
    :class="classes"
    @click="onSelect"
  >
    <slot />
  </button>
</template>
