<script lang="ts">
/**
 * Ported from BoardUI `components/base/table/table.tsx` (`TableColumn`, MIT).
 * A column of a MeiTable: declared inside MeiTableHeader, which draws one
 * `<th>` per column in the order they are declared. `id` is what cells line up
 * with and what `sortDescriptor.column` refers to; `isRowHeader` marks the
 * column that names the row.
 *
 *   <MeiTableColumn id="name" is-row-header>姓名</MeiTableColumn>
 *   <MeiTableColumn id="role" allows-sorting>角色</MeiTableColumn>
 */
export interface TableColumnProps {
  id: ListKey;
  /** The column that identifies each row. */
  isRowHeader?: boolean;
  /** Lets the header be clicked to sort by this column; the table emits `sort`. */
  allowsSorting?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { useTable } from './table-context';

defineOptions({ name: 'MeiTableColumn', inheritAttrs: false });

const props = withDefaults(defineProps<TableColumnProps>(), { isRowHeader: false, allowsSorting: false });
const attrs = useAttrs();
const table = useTable();

const ariaSort = computed(() => {
  const descriptor = table?.sortDescriptor.value;
  if (!props.allowsSorting || descriptor?.column !== props.id) return undefined;
  return descriptor.direction === 'descending' ? 'descending' : 'ascending';
});
const requestSort = () => {
  if (props.allowsSorting) table?.requestSort(props.id);
};
const onKeydown = (event: KeyboardEvent) => {
  if (props.allowsSorting && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    requestSort();
  }
};

const classes = computed(() => cx(attrs.class as string | undefined, props.allowsSorting && 'cursor-pointer'));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <th
    v-bind="restAttrs"
    scope="col"
    :aria-sort="ariaSort"
    :tabindex="props.allowsSorting ? 0 : undefined"
    :class="classes"
    @click="requestSort"
    @keydown="onKeydown"
  >
    <slot />
  </th>
</template>
