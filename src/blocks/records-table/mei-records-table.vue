<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * A table of records for the dashboard templates: a count, a search box and
 * a dropdown a filter, headings that sort, rows of plain text, pages. A column
 * says how its cell reads; one that needs more than text (an avatar, a chip)
 * is drawn through its `cell-<key>` slot, and the `actions` slot adds a last
 * column of its own — a row's buttons. The rows stay with the caller — the
 * table only reads them.
 *
 *   const columns: RecordsTableColumn<Order>[] = [
 *     { key: 'customer', header: '客户', width: 'w-[240px]' },
 *     { key: 'total', header: '金额', align: 'end', value: (row) => `¥${row.total}` },
 *   ];
 *   const filters = [{ key: 'status', label: '全部状态', options: [{ value: 'paid', label: '已支付' }] }];
 *   <MeiRecordsTable :rows="orders" :columns="columns" :filters="filters" :get-row-id="(row) => row.id" item-label="笔订单" :search-keys="['customer']">
 *     <template #cell-customer="{ row }"><MeiAvatar initials="…" /> {{ row.customer }}</template>
 *     <template #actions="{ row }"><MeiIconButton :icon="RiDeleteBinLine" :aria-label="`删除${row.id}`" @click="remove(row)" /></template>
 *   </MeiRecordsTable>
 */
import type { Component } from 'vue';

/** How one column reads. `width` is a class on every cell of the column, so the table keeps its shape. */
export interface RecordsTableColumn<T> {
  key: string;
  header: string;
  /** The cell's text. Default the row's own field of the column's name. A column drawn whole by its `cell-<key>` slot needs none. */
  value?: (row: T) => string | number | null | undefined;
  /** What the heading sorts by when it is not the text. Default the text. */
  sortValue?: (row: T) => string | number;
  align?: 'start' | 'end';
  width?: string;
  /** Sorts by its heading. Default on when there is something to sort by. */
  sortable?: boolean;
  /** Drawn before the heading. */
  icon?: Component;
}

/** A dropdown in the toolbar that narrows one column: "全部状态", then its values. */
export interface RecordsTableFilter<T> {
  /** The column it narrows. */
  key: string;
  /** The first item, chosen while nothing is: "全部状态". */
  label: string;
  ariaLabel?: string;
  options: { value: string; label: string; /** Whether the row is in this option; default: the column's value is `value`. */ match?: (row: T) => boolean }[];
}

export interface RecordsTableProps<T> {
  rows: T[];
  columns: RecordsTableColumn<T>[];
  getRowId: (row: T) => string;
  /** The unit written after the count, measure word included: "位客户". Default "条记录". */
  itemLabel?: string;
  /** Rows a page; 0 shows them all. Default 8. */
  pageSize?: number;
  /** The columns the search box looks in. None hides the box. */
  searchKeys?: string[];
  /** A dropdown a column in the toolbar. None, and there are none. */
  filters?: RecordsTableFilter<T>[];
  /** A checkbox a row, and one for the page. */
  selectable?: boolean;
  /** A skeleton page in place of the rows. */
  loading?: boolean;
  /** Whether a heading sorts at all. Default on. */
  sortable?: boolean;
  ariaLabel?: string;
  labels?: RecordsTableLabels;
}

export interface RecordsTableLabels {
  search?: string;
  empty?: string;
  previousPage?: string;
  nextPage?: string;
  /** The last column's heading when there is an `actions` slot. */
  actions?: string;
}
</script>

<script setup lang="ts" generic="T extends object">
import { computed, ref, watch } from 'vue';
import { createPaginatedRowModel, createSortedRowModel, rowPaginationFeature, rowSelectionFeature, rowSortingFeature, sortFns, tableFeatures, useTable } from '@tanstack/vue-table';
import type { ColumnDef, PaginationState, RowSelectionState, SortingState, Updater } from '@tanstack/vue-table';
import MeiCheckbox from '@/base/checkbox/mei-checkbox.vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import MeiInput from '@/base/input/mei-input.vue';
import MeiPagination from '@/base/pagination/mei-pagination.vue';
import MeiSkeleton from '@/base/skeleton/mei-skeleton.vue';
import MeiTable from '@/base/table/mei-table.vue';
import MeiTableBody from '@/base/table/mei-table-body.vue';
import MeiTableCell from '@/base/table/mei-table-cell.vue';
import MeiTableColumn from '@/base/table/mei-table-column.vue';
import MeiTableHeader from '@/base/table/mei-table-header.vue';
import MeiTableRow from '@/base/table/mei-table-row.vue';
import { useFormat } from '@/foundations/format';
import { ChevronSortDown } from '@/foundations/icons/chevrons';
import { RiArrowDownSLine, RiSearchLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiRecordsTable' });

const props = withDefaults(defineProps<RecordsTableProps<T>>(), {
  itemLabel: undefined,
  pageSize: 8,
  searchKeys: () => [],
  filters: () => [],
  selectable: false,
  loading: false,
  sortable: true,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:selected': [ids: string[]];
  rowClick: [row: T];
  /** A filter was chosen or cleared: the chosen value a filter's key, left out when cleared. */
  filterChange: [filters: Record<string, string>];
}>();
const format = useFormat();

/* ------------------------------------------------------------- TanStack */
// TanStack Table v9: a feature, the row model it contributes and the function registries it reads are all listed here
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  rowSelectionFeature,
});

/** A cell's text: what its column says, or else the row's own field of that name. */
const textOf = (column: RecordsTableColumn<T>, row: T): string => {
  const value = column.value ? column.value(row) : (row as Record<string, unknown>)[column.key];
  return value === undefined || value === null ? '' : String(value);
};

const columns = computed<ColumnDef<typeof features, T>[]>(() =>
  props.columns.map((column) => ({
    id: column.key,
    header: column.header,
    // A number sorts as one, however its cell writes it; anything else sorts as it reads
    accessorFn: (row: T) => {
      if (column.sortValue) return column.sortValue(row);
      const raw = (row as Record<string, unknown>)[column.key];
      return typeof raw === 'number' ? raw : textOf(column, row);
    },
    enableSorting: props.sortable && (column.sortable ?? true),
  })),
);

type TableState = { sorting: SortingState; rowSelection: RowSelectionState; pagination: PaginationState };
const state = ref<TableState>({ sorting: [], rowSelection: {}, pagination: { pageIndex: 0, pageSize: Math.max(1, props.pageSize) } });
const patch = <K extends keyof TableState>(key: K, updater: Updater<TableState[K]>) => {
  const next = typeof updater === 'function' ? (updater as (previous: TableState[K]) => TableState[K])(state.value[key]) : updater;
  state.value = { ...state.value, [key]: next };
  if (key === 'rowSelection') emit('update:selected', Object.keys(state.value.rowSelection));
};

/* The search looks through the columns it is told to, by their text; the filters keep the rows their option admits */
const query = ref('');
const chosen = ref<Record<string, string>>({});
const setFilter = (key: string, value: string | undefined) => {
  const next = { ...chosen.value };
  if (value === undefined) delete next[key];
  else next[key] = value;
  chosen.value = next;
  table.setPageIndex(0);
  emit('filterChange', next);
};
const filterLabel = (filter: RecordsTableFilter<T>) => (chosen.value[filter.key] === undefined ? filter.label : (filter.options.find((option) => option.value === chosen.value[filter.key])?.label ?? filter.label));
const filtered = computed(() => {
  const needle = query.value.trim().toLowerCase();
  const seekers = props.columns.filter((column) => props.searchKeys.includes(column.key));
  return props.rows.filter((row) => {
    if (needle !== '' && props.searchKeys.length > 0 && !seekers.some((column) => textOf(column, row).toLowerCase().includes(needle))) return false;
    return props.filters.every((filter) => {
      const value = chosen.value[filter.key];
      if (value === undefined) return true;
      const option = filter.options.find((entry) => entry.value === value);
      if (!option) return true;
      if (option.match) return option.match(row);
      const column = props.columns.find((entry) => entry.key === filter.key);
      return String(column?.value ? column.value(row) : (row as Record<string, unknown>)[filter.key]) === value;
    });
  });
});
watch(
  () => props.pageSize,
  (pageSize) => patch('pagination', { pageIndex: 0, pageSize: Math.max(1, pageSize) }),
);

const table = useTable({
  features,
  data: filtered,
  columns,
  getRowId: (row: T) => props.getRowId(row),
  state,
  onSortingChange: (updater) => patch('sorting', updater),
  onRowSelectionChange: (updater) => patch('rowSelection', updater),
  onPaginationChange: (updater) => patch('pagination', updater),
  enableRowSelection: props.selectable,
  manualPagination: props.pageSize === 0,
});

const headers = computed(() => table.getHeaderGroups()[0]?.headers ?? []);
const rows = computed(() => (props.pageSize === 0 ? table.getCoreRowModel().rows : table.getPaginatedRowModel().rows));
const totalPages = computed(() => table.getPageCount());
const pageIndex = computed(() => state.value.pagination.pageIndex);
const byKey = computed(() => new Map(props.columns.map((column) => [column.key, column])));
const sortHandler = (id: string) => table.getColumn(id)?.getToggleSortingHandler();
const isSorted = (id: string) => table.getColumn(id)?.getIsSorted() ?? false;

/* A search or a filter starts again from the first page */
watch([query, chosen], () => table.setPageIndex(0));
</script>

<template>
  <section :aria-busy="props.loading || undefined" :class="cx('flex w-full flex-col rounded-2xl border border-border-table pt-2', totalPages > 1 ? 'pb-3' : 'pb-0')">
    <!-- Toolbar: the count, then whatever the host adds, then the search -->
    <div class="flex w-full flex-wrap items-center justify-between gap-3 px-3 py-1">
      <div class="flex flex-col justify-center">
        <p class="text-body-medium whitespace-nowrap text-text-tertiary">搜索结果</p>
        <span v-if="props.loading" class="flex h-5 items-center"><MeiSkeleton shape="text" class="h-3.5 w-24" /></span>
        <p v-else class="text-body-medium whitespace-nowrap text-text-primary">共 {{ format.number(filtered.length) }} {{ props.itemLabel ?? '条记录' }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2.5">
        <slot name="toolbar" />
        <!-- A filter a column: the first item clears it -->
        <MeiDropdown v-for="filter in props.filters" :key="filter.key">
          <MeiDropdownTrigger
            class="flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-border-button-default bg-foreground-full px-2.5 text-body-medium text-text-primary shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            :aria-label="filter.ariaLabel ?? filter.label"
          >
            <span class="truncate">{{ filterLabel(filter) }}</span>
            <RiArrowDownSLine class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          </MeiDropdownTrigger>
          <MeiDropdownPopover :aria-label="filter.ariaLabel ?? filter.label" panel-class-name="w-[180px]">
            <MeiDropdownGroup>
              <MeiDropdownItem :selected="chosen[filter.key] === undefined" @select="setFilter(filter.key, undefined)">{{ filter.label }}</MeiDropdownItem>
              <MeiDropdownItem v-for="option in filter.options" :key="option.value" :selected="chosen[filter.key] === option.value" @select="setFilter(filter.key, option.value)">{{ option.label }}</MeiDropdownItem>
            </MeiDropdownGroup>
          </MeiDropdownPopover>
        </MeiDropdown>
        <!-- A real field (label wired, value held by the field): a bare input would be emptied on every re-render -->
        <MeiInput
          v-if="props.searchKeys.length"
          v-model="query"
          :aria-label="props.labels?.search ?? '搜索'"
          :placeholder="props.labels?.search ?? '搜索'"
          :leading-icon="RiSearchLine"
          field-class-name="w-[180px] rounded-full bg-background-secondary-default"
          class="text-body-medium"
        />
      </div>
    </div>

    <div class="mt-2">
      <MeiTable :aria-label="props.ariaLabel ?? '记录'" size="sm" selection-mode="none" :class="props.pageSize === 0 ? '' : 'min-w-[720px]'">
        <MeiTableHeader>
          <MeiTableColumn v-for="header in headers" :id="header.id" :key="header.id" :is-row-header="header.index === 0" :class="cx(byKey.get(header.id)?.width, byKey.get(header.id)?.align === 'end' && 'text-right')">
            <div v-if="props.selectable && header.index === 0" class="flex items-center gap-2">
              <MeiCheckbox
                aria-label="全选本页"
                :is-disabled="props.loading"
                :is-selected="!props.loading && table.getIsAllPageRowsSelected()"
                :is-indeterminate="!props.loading && table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()"
                @change="(selected) => table.toggleAllPageRowsSelected(Boolean(selected))"
              />
              <button v-if="byKey.get(header.id)?.sortable !== false && header.column.getCanSort()" type="button" class="flex cursor-pointer items-center gap-0.5" @click="sortHandler(header.id)?.($event)">
                {{ header.column.columnDef.header }}
                <ChevronSortDown :class="cx('size-6 shrink-0 transition-[transform,color] duration-150', isSorted(header.id) === 'asc' && 'rotate-180', isSorted(header.id) ? 'text-text-secondary' : 'text-text-tertiary')" />
              </button>
              <template v-else>{{ header.column.columnDef.header }}</template>
            </div>
            <button v-else-if="byKey.get(header.id)?.sortable !== false && header.column.getCanSort()" type="button" class="flex cursor-pointer items-center gap-0.5" @click="sortHandler(header.id)?.($event)">
              <component :is="byKey.get(header.id)?.icon" v-if="byKey.get(header.id)?.icon" class="size-4 text-text-tertiary" aria-hidden="true" />
              {{ header.column.columnDef.header }}
              <ChevronSortDown :class="cx('size-6 shrink-0 transition-[transform,color] duration-150', isSorted(header.id) === 'asc' && 'rotate-180', isSorted(header.id) ? 'text-text-secondary' : 'text-text-tertiary')" />
            </button>
            <template v-else>{{ header.column.columnDef.header }}</template>
          </MeiTableColumn>
          <MeiTableColumn v-if="$slots.actions" id="actions" class="w-[148px] text-right">{{ props.labels?.actions ?? '操作' }}</MeiTableColumn>
        </MeiTableHeader>

        <MeiTableBody>
          <MeiTableRow v-if="props.loading" v-for="index in props.pageSize" :id="`loading-${index}`" :key="`loading-${index}`">
            <MeiTableCell v-for="column in props.columns" :key="column.key" :class="cx('whitespace-nowrap', column.width, column.align === 'end' && 'text-right')">
              <MeiSkeleton shape="text" class="h-3.5 w-3/4" />
            </MeiTableCell>
          </MeiTableRow>

          <template v-else-if="rows.length">
            <MeiTableRow
              v-for="row in rows"
              :id="row.id"
              :key="row.id"
              :class="cx(props.selectable && row.getIsSelected() && 'bg-background-secondary-default')"
              @click="emit('rowClick', row.original)"
            >
              <MeiTableCell v-for="column in props.columns" :key="column.key" :class="cx('whitespace-nowrap', column.width, column.align === 'end' && 'text-right')">
                <div v-if="props.selectable && column.key === props.columns[0]?.key" class="flex items-center gap-2">
                  <MeiCheckbox aria-label="选择行" :is-selected="row.getIsSelected()" @change="(selected) => row.toggleSelected(Boolean(selected))" />
                  <slot :name="`cell-${column.key}`" :row="row.original" :value="textOf(column, row.original)">{{ textOf(column, row.original) }}</slot>
                </div>
                <slot v-else :name="`cell-${column.key}`" :row="row.original" :value="textOf(column, row.original)">{{ textOf(column, row.original) }}</slot>
              </MeiTableCell>
              <!-- The row's buttons; a press here is not a press on the row -->
              <MeiTableCell v-if="$slots.actions" class="w-[148px]">
                <div class="flex items-center justify-end gap-1" @click.stop>
                  <slot name="actions" :row="row.original" />
                </div>
              </MeiTableCell>
            </MeiTableRow>
          </template>

          <MeiTableRow v-else id="records-table-empty">
            <MeiTableCell :colspan="headers.length + ($slots.actions ? 1 : 0)">
              <div class="flex h-32 items-center justify-center text-body-medium text-text-tertiary">{{ props.labels?.empty ?? '没有匹配的结果。' }}</div>
            </MeiTableCell>
          </MeiTableRow>
        </MeiTableBody>
      </MeiTable>
    </div>

    <div v-if="totalPages > 1" class="border-t border-separator-border px-3 pt-3">
      <MeiPagination
        :page="pageIndex + 1"
        :total-pages="totalPages"
        :previous-label="props.labels?.previousPage ?? '上一页'"
        :next-label="props.labels?.nextPage ?? '下一页'"
        @change="(page) => table.setPageIndex(page - 1)"
      />
    </div>
  </section>
</template>
