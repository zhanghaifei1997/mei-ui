<script lang="ts">
/**
 * Ported from BoardUI `components/base/table/table.tsx` (MIT).
 *
 * Table primitive — semantic markup, keyboard navigation between rows, row
 * selection and sortable columns, styled through the `.bui-table` rules that
 * ship with MeiUI's stylesheet.
 *
 *   <MeiTable aria-label="客户" selection-mode="multiple" v-model="selected" size="md">
 *     <MeiTableHeader>
 *       <MeiTableColumn id="name" is-row-header>姓名</MeiTableColumn>
 *       <MeiTableColumn id="role" allows-sorting>角色</MeiTableColumn>
 *     </MeiTableHeader>
 *     <MeiTableBody>
 *       <MeiTableRow v-for="person in people" :key="person.id" :id="person.id">
 *         <MeiTableCell>{{ person.name }}</MeiTableCell>
 *         <MeiTableCell>{{ person.role }}</MeiTableCell>
 *       </MeiTableRow>
 *     </MeiTableBody>
 *   </MeiTable>
 *
 * Sizes: `md` (comfortable rows) and `sm` (dense rows), set once for the table.
 * `v-model` is the set of selected row keys; a click or Space toggles a row
 * (a single-selection table swaps it). A sortable column header emits `sort`
 * with the next `{ column, direction }` — hold the state yourself or hand it
 * to `@tanstack/vue-table` for sorting, filtering and pagination logic.
 */
export interface TableProps {
  size?: TableSize;
  /** Classes for the scroll container that wraps the table. */
  containerClassName?: string;
  selectionMode?: TableSelectionMode;
  /** Controlled selected row keys (`v-model`). */
  modelValue?: Iterable<ListKey>;
  /** React Aria spelling of the controlled selection. */
  selectedKeys?: Iterable<ListKey>;
  defaultSelectedKeys?: Iterable<ListKey>;
  /** Which column is sorted, and which way. */
  sortDescriptor?: SortDescriptor;
}

export type TableSize = 'sm' | 'md';
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { byDocumentOrder, provideTable, type SortDescriptor, type TableSelectionMode } from './table-context';

defineOptions({ name: 'MeiTable', inheritAttrs: false });

const props = withDefaults(defineProps<TableProps>(), { size: 'md', selectionMode: 'none' });
const emit = defineEmits<{
  'update:modelValue': [keys: Set<ListKey>];
  selectionChange: [keys: Set<ListKey>];
  sort: [descriptor: SortDescriptor];
}>();
const attrs = useAttrs();

const toSet = (keys: Iterable<ListKey> | undefined) => new Set<ListKey>(keys ?? []);

// The selection lives here unless the consumer controls it
const inner = ref<Set<ListKey>>(toSet(props.defaultSelectedKeys));
const selected = computed<Set<ListKey>>(() => (props.modelValue !== undefined || props.selectedKeys !== undefined ? toSet(props.modelValue ?? props.selectedKeys) : inner.value));
const selectionMode = computed<TableSelectionMode>(() => props.selectionMode);

const select = (key: ListKey) => {
  if (props.selectionMode === 'none') return;
  const next = new Set(props.selectionMode === 'single' ? [] : selected.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  inner.value = next;
  emit('update:modelValue', next);
  emit('selectionChange', next);
};

const sortDescriptor = computed(() => props.sortDescriptor);
const requestSort = (column: ListKey) => {
  const direction: SortDescriptor['direction'] =
    props.sortDescriptor?.column === column && props.sortDescriptor.direction === 'ascending' ? 'descending' : 'ascending';
  emit('sort', { column, direction });
};

// Rows register as they mount; navigation compares their document position
const rows = ref<HTMLElement[]>([]);
const registerRow = (element: HTMLElement) => {
  if (!rows.value.includes(element)) rows.value = [...rows.value, element];
};
const unregisterRow = (element: HTMLElement) => {
  rows.value = rows.value.filter((row) => row !== element);
};
const rowKey = (element: HTMLElement) => (element.dataset.key as string | undefined) ?? null;

const focusedKey = ref<ListKey | null>(null);
const focusRow = (key: ListKey, delta = 0) => {
  const ordered = [...rows.value].sort(byDocumentOrder);
  const index = ordered.findIndex((row) => rowKey(row) === key);
  const target = index < 0 ? undefined : ordered[index + delta];
  if (target) {
    focusedKey.value = rowKey(target);
    target.focus();
  }
};
onBeforeUnmount(() => {
  rows.value = [];
});

provideTable({ selectionMode, selected, sortDescriptor, requestSort, rows, registerRow, unregisterRow, focusedKey, focusRow, select });

const containerClasses = computed(() => cx('w-full overflow-x-auto', props.containerClassName));
const classes = computed(() =>
  cx('bui-table', props.size === 'sm' && 'bui-table-sm', attrs.class as string | undefined),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div :class="containerClasses">
    <table v-bind="restAttrs" :class="classes"><slot /></table>
  </div>
</template>
