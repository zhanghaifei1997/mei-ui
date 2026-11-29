<script lang="ts">
/**
 * Ported from BoardUI `components/base/select/select.tsx` (`SelectItem`, MIT).
 * A row of the MeiSelect list. Content is free-form: text, or a StatusDot plus
 * text for status selects. `textValue` is what the trigger shows once the row
 * is selected and what typeahead matches; it defaults to the row's text.
 *
 *   <MeiSelectItem id="active" text-value="活跃"><MeiStatusDot color="lime" /> 活跃</MeiSelectItem>
 */
export interface SelectItemProps {
  /** The row's key: the select's value when it is chosen. */
  id: ListKey;
  textValue?: string;
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, shallowRef, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { MENU_ITEM, MENU_ITEM_ACTIVE, MENU_ITEM_COMPACT } from '@/base/dropdown/menu-styles';
import { SelectContextKey } from './select-context';
import type { ListKey } from '@/aria/listbox/list-navigation';

defineOptions({ name: 'MeiSelectItem', inheritAttrs: false });

const props = withDefaults(defineProps<SelectItemProps>(), { isDisabled: false });
const attrs = useAttrs();

const select = inject(SelectContextKey, null);
if (!select) throw new Error('MeiSelectItem must be inside a MeiSelect');

const el = shallowRef<HTMLElement | null>(null);
const option = select.list.useOption({
  key: props.id,
  textValue: () => props.textValue ?? '',
  disabled: () => props.isDisabled,
  el,
});

const selected = computed(() => select.selectedKey.value === props.id);

const classes = computed(() =>
  cx(
    MENU_ITEM,
    select.size.value === 'sm'
      ? [MENU_ITEM_COMPACT, 'text-body-2-medium']
      : [select.variant.value === 'compact' && MENU_ITEM_COMPACT, 'text-body-medium'],
    (option.highlighted.value || selected.value) && MENU_ITEM_ACTIVE,
    props.isDisabled && 'cursor-not-allowed text-text-disabled',
    attrs.class as string | undefined,
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const choose = () => {
  if (props.isDisabled) return;
  select.select(props.id);
};
</script>

<template>
  <div
    ref="el"
    v-bind="{ ...restAttrs, ...option.attrs.value }"
    :aria-selected="selected"
    :class="classes"
    @pointerenter="option.highlight"
    @pointermove="option.highlight"
    @click="choose"
  >
    <slot />
  </div>
</template>
