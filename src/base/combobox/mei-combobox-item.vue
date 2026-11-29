<script lang="ts">
/**
 * Ported from BoardUI `components/base/combobox/combobox.tsx` (`ComboBoxItem`, MIT).
 * A row in the list. Content is free-form: an avatar and a name, a flag and a
 * country. A single combobox marks the chosen row with a check at its end; a
 * multiple one leads every row with a checkbox. Rows whose text does not match
 * the query are hidden.
 *
 *   <MeiComboboxItem id="maya" text-value="Maya Roy"><MeiAvatar … /> Maya Roy</MeiComboboxItem>
 */
export interface ComboBoxItemProps {
  /** The row's key: the combobox's value when it is picked. */
  id: ListKey;
  /** Matched against the query, and shown as the tag when picked. Defaults to the row's text. */
  textValue?: string;
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, onMounted, ref, shallowRef, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { MENU_ITEM, MENU_ITEM_ACTIVE, MENU_ITEM_COMPACT } from '@/base/dropdown/menu-styles';
import MeiCheckboxGlyph from '@/base/checkbox/mei-checkbox-glyph.vue';
import { RiCheckLine } from '@/icons/generated/index';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { reportToListSection } from '@/aria/listbox/list-section';
import { ComboBoxContextKey } from './combobox-context';

defineOptions({ name: 'MeiComboboxItem', inheritAttrs: false });

const props = withDefaults(defineProps<ComboBoxItemProps>(), { isDisabled: false });
const attrs = useAttrs();

const combo = inject(ComboBoxContextKey, null);
if (!combo) throw new Error('MeiComboboxItem must be inside a MeiCombobox');

const el = shallowRef<HTMLElement | null>(null);
const text = ref(props.textValue ?? '');
onMounted(() => {
  // A row without an explicit textValue is matched by its rendered text
  if (!text.value) text.value = (el.value?.textContent ?? '').trim();
});

const hidden = computed(() => !combo.matches(text.value));

const option = combo.list.useOption({
  key: props.id,
  textValue: () => text.value,
  disabled: () => props.isDisabled,
  hidden: () => hidden.value,
  el,
});

reportToListSection(
  () => props.id,
  () => hidden.value,
);

const isSelected = computed(() => combo.selectedKeys.value.includes(props.id));

const classes = computed(() =>
  cx(
    MENU_ITEM,
    MENU_ITEM_COMPACT,
    combo.size.value === 'small' ? 'text-body-2-medium' : 'text-body-medium',
    option.highlighted.value && MENU_ITEM_ACTIVE,
    props.isDisabled && 'cursor-not-allowed text-text-disabled',
    attrs.class as string | undefined,
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const pick = () => {
  if (props.isDisabled) return;
  combo.toggle(props.id);
};
</script>

<template>
  <div
    v-show="!hidden"
    ref="el"
    v-bind="{ ...restAttrs, ...option.attrs.value }"
    :aria-selected="isSelected"
    :class="classes"
    @pointerenter="option.highlight"
    @pointermove="option.highlight"
    @click="pick"
  >
    <template v-if="combo.selectionMode.value === 'multiple'">
      <MeiCheckboxGlyph
        :size="combo.size.value === 'small' ? 'sm' : 'md'"
        :is-selected="isSelected"
        :is-indeterminate="false"
        :is-focus-visible="false"
        :is-disabled="props.isDisabled"
        :is-hovered="option.highlighted.value"
      />
      <span class="flex min-w-0 flex-1 items-center gap-2"><slot /></span>
    </template>
    <template v-else>
      <span class="flex min-w-0 flex-1 items-center gap-2"><slot /></span>
      <RiCheckLine v-if="isSelected" class="size-4 shrink-0 text-accent-500" aria-hidden="true" />
    </template>
  </div>
</template>
