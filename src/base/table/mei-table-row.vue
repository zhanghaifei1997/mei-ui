<script lang="ts">
/**
 * Ported from BoardUI `components/base/table/table.tsx` (`TableRow`, MIT).
 * One row of a MeiTableBody. `id` is the row's key: what the table's selection
 * refers to. Rows are in the tab order one at a time (Arrow Up / Down move
 * between them) and a click or Space selects the row when the table has a
 * `selectionMode`.
 *
 *   <MeiTableRow v-for="person in people" :key="person.id" :id="person.id">…</MeiTableRow>
 */
export interface TableRowProps {
  id: ListKey;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { useFocusRing } from '@/aria/focus';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { useTable } from './table-context';

defineOptions({ name: 'MeiTableRow', inheritAttrs: false });

const props = defineProps<TableRowProps>();
const attrs = useAttrs();
const table = useTable();

const rowRef = ref<HTMLElement | null>(null);
// The hook marks the row with `data-focus-visible`, which the `.bui-table` rules read
useFocusRing(rowRef, { within: false });

onMounted(() => {
  if (rowRef.value) table?.registerRow(rowRef.value);
});
onBeforeUnmount(() => {
  if (rowRef.value) table?.unregisterRow(rowRef.value);
});

const key = computed<ListKey>(() => props.id);
const isSelected = computed(() => table?.selected.value.has(key.value as ListKey) ?? false);
const isFocused = computed(() => table?.focusedKey.value === key.value);

const onClick = () => {
  table?.focusRow(key.value as ListKey);
  table?.select(key.value as ListKey);
};
const onKeydown = (event: KeyboardEvent) => {
  if (!table) return;
  switch (event.key) {
    case 'ArrowDown': {
      event.preventDefault();
      table.focusRow(key.value as ListKey, 1);
      break;
    }
    case 'ArrowUp': {
      event.preventDefault();
      table.focusRow(key.value as ListKey, -1);
      break;
    }
    case ' ':
    case 'Enter': {
      if ((event.target as HTMLElement).closest('a, button, input, [role="button"]')) return;
      event.preventDefault();
      table.select(key.value as ListKey);
      break;
    }
    default:
  }
};

const classes = computed(() => cx(attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <tr
    ref="rowRef"
    v-bind="restAttrs"
    :data-key="props.id"
    :aria-selected="table?.selectionMode.value !== 'none' ? isSelected : undefined"
    :tabindex="isFocused ? 0 : -1"
    :class="classes"
    @click="onClick"
    @keydown="onKeydown"
    @focusin="table && (table.focusedKey.value = props.id)"
  >
    <slot />
  </tr>
</template>
