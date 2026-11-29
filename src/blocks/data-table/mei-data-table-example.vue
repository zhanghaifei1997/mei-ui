<script lang="ts">
/**
 * Ported from BoardUI 'components/application/data-table/data-table.tsx' (MIT).
 *
 * Advanced Data Table - the BoardUI table primitives rendered from a
 * TanStack Table instance, styled to match the dashboard template's customers
 * table (node 3731:3201). TanStack owns sorting / pagination / row selection
 * (upstream uses the React binding; here `@tanstack/vue-table`); the
 * price/product/region/search filters pre-filter the rows.
 *
 * `isLoading` swaps the body for a page of Skeleton rows: the header stays,
 * and each cell holds a placeholder the size of what lands there (checkbox,
 * avatar and name, the purchase select, the status and price chips, the date,
 * the three actions) at either density, so the rows keep their 59px / 45px
 * height and nothing moves when the data arrives. The rows then fade in.
 *
 *   <MeiDataTableExample />
 *   <MeiDataTableExample :page-size="5" :show-size-toggle="false" />
 *   <MeiDataTableExample :is-loading="loading" />
 */
export interface DataTableExampleProps {
  /** Show the 标准 / 紧凑 density control below the table. */
  showSizeToggle?: boolean;
  /** Rows per page - the landing collage shows the 5-row crop from Figma. */
  pageSize?: number;
  /** Shows a page of Skeleton rows in place of the data, with the header in place. */
  isLoading?: boolean;
}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { createPaginatedRowModel, createSortedRowModel, rowPaginationFeature, rowSelectionFeature, rowSortingFeature, sortFns, tableFeatures, useTable } from '@tanstack/vue-table';
import type { ColumnDef, PaginationState, RowSelectionState, SortingState, Updater } from '@tanstack/vue-table';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiCheckbox from '@/base/checkbox/mei-checkbox.vue';
import MeiInputBase from '@/base/input/mei-input-base.vue';
import MeiPagination from '@/base/pagination/mei-pagination.vue';
import MeiSegmentedControl from '@/base/segmented-control/mei-segmented-control.vue';
import MeiSegmentedControlItem from '@/base/segmented-control/mei-segmented-control-item.vue';
import MeiSelect from '@/base/select/mei-select.vue';
import MeiSelectItem from '@/base/select/mei-select-item.vue';
import MeiSkeleton from '@/base/skeleton/mei-skeleton.vue';
import MeiTable from '@/base/table/mei-table.vue';
import MeiTableBody from '@/base/table/mei-table-body.vue';
import MeiTableCell from '@/base/table/mei-table-cell.vue';
import MeiTableColumn from '@/base/table/mei-table-column.vue';
import MeiTableHeader from '@/base/table/mei-table-header.vue';
import MeiTableRow from '@/base/table/mei-table-row.vue';
import type { TableSize } from '@/base/table/mei-table.vue';
import MeiTooltip from '@/base/tooltip/mei-tooltip.vue';
import MeiTooltipTrigger from '@/base/tooltip/mei-tooltip-trigger.vue';
import { useFormat } from '@/foundations/format';
import { ChevronSortDown } from '@/foundations/icons/chevrons';
import { RiDeleteBin6Line, RiEditLine, RiSearchLine } from '@/icons/generated/index';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { cx } from '@/utils/cx';
import { CUSTOMERS, LOADING_WIDTHS, PER_PAGE, PRICE_BUCKETS, PRODUCTS, REGIONS, formatPrice, initialsOf } from './data-table-data';
import type { Customer } from './data-table-data';
import MeiPurchaseSelect from './mei-purchase-select.vue';
import MeiTableRowActions from './mei-table-row-actions.vue';

defineOptions({ name: 'MeiDataTableExample' });

const props = withDefaults(defineProps<DataTableExampleProps>(), { showSizeToggle: true, pageSize: PER_PAGE, isLoading: false });
const format = useFormat();

/* ------------------------------------------------------------- TanStack */

// TanStack Table v9: a feature, the row model it contributes and the function
// registries it reads are all listed here — without `sortedRowModel` /
// `paginatedRowModel` the table would sort and page its state but hand back
// the unsorted, unpaginated rows, and without `sortFns` a sort has nothing to
// sort with.
const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns,
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
  rowSelectionFeature,
});

const columns: ColumnDef<typeof features, Customer>[] = [
  { accessorKey: 'name', header: '客户姓名' },
  { id: 'purchase', enableSorting: false, header: '购买状态' },
  { id: 'status', enableSorting: false, header: '状态' },
  { accessorKey: 'updatedTs', header: '最近更新' },
  { accessorKey: 'price', header: '金额' },
  { id: 'actions', enableSorting: false, header: '操作' },
];

// The view's own state: one Vue ref is the source of truth and the table reads it
type TableState = { sorting: SortingState; rowSelection: RowSelectionState; pagination: PaginationState };
const state = ref<TableState>({
  sorting: [],
  rowSelection: { 1: true, 2: true },
  pagination: { pageIndex: 0, pageSize: props.pageSize },
});

const patch = <K extends keyof TableState>(key: K, updater: Updater<TableState[K]>) => {
  const next = typeof updater === 'function' ? (updater as (previous: TableState[K]) => TableState[K])(state.value[key]) : updater;
  state.value = { ...state.value, [key]: next };
};

const priceFilter = ref('all');
const productFilter = ref('all');
const regionFilter = ref('all');
const query = ref('');
const density = ref<TableSize>('md');
const avatarSize = computed(() => (density.value === 'sm' ? 'xs' : 'sm'));

const data = computed(() => {
  const bucket = PRICE_BUCKETS.find((b) => b.id === priceFilter.value) ?? PRICE_BUCKETS[0]!;
  const q = query.value.trim().toLowerCase();
  return CUSTOMERS.filter(
    (c) =>
      bucket.test(c.price) &&
      (productFilter.value === 'all' || c.product === productFilter.value) &&
      (regionFilter.value === 'all' || c.region === regionFilter.value) &&
      (q === '' || c.name.toLowerCase().includes(q)),
  );
});

const table = useTable({
  features,
  data,
  columns,
  getRowId: (row: Customer) => row.id,
  state,
  onSortingChange: (updater) => patch('sorting', updater),
  onRowSelectionChange: (updater) => patch('rowSelection', updater),
  onPaginationChange: (updater) => patch('pagination', updater),
  enableRowSelection: true,
});

const resetPage = () => table.setPageIndex(0);

const headers = computed(() => table.getHeaderGroups()[0]?.headers ?? []);
const rows = computed(() => table.getPaginatedRowModel().rows);
const totalPages = computed(() => table.getPageCount());
const pageIndex = computed(() => state.value.pagination.pageIndex);

const colWidths: Record<string, string> = {
  name: 'w-[240px]',
  purchase: 'w-[172px]',
  status: 'w-[168px]',
  updatedTs: 'w-[160px]',
  price: 'w-[140px]',
  actions: 'w-[132px]',
};

/* -------------------------------------------------------------- toolbar */

const onKey = (setter: (value: string) => void) => (key: ListKey) => {
  setter(String(key));
  resetPage();
};
const onPriceFilter = onKey((value) => (priceFilter.value = value));
const onProductFilter = onKey((value) => (productFilter.value = value));
const onRegionFilter = onKey((value) => (regionFilter.value = value));
const onSearch = (event: Event) => {
  query.value = (event.target as HTMLInputElement).value;
  resetPage();
};

/* ----------------------------------------------------------- rendering */

// Rows fade in once data replaces the placeholders, and only then: paging
// through loaded data stays instant.
const revealRows = ref(false);
watch(
  () => props.isLoading,
  (isLoading) => {
    revealRows.value = !isLoading;
  },
);

const loadingRows = computed(() => LOADING_WIDTHS.slice(0, props.pageSize));

const sortHandler = (id: string) => table.getColumn(id)?.getToggleSortingHandler();
const isSorted = (id: string) => table.getColumn(id)?.getIsSorted() ?? false;
const canSort = (id: string) => table.getColumn(id)?.getCanSort() ?? false;

const rowClass = (selected: boolean) => cx(revealRows.value && 'transition-opacity duration-300 ease-out starting:opacity-0');
const rowStyle = (selected: boolean) => (selected ? { backgroundColor: 'var(--mei-color-background-secondary-default)' } : undefined);

const sectionClass = computed(() => cx('flex w-full flex-col rounded-2xl border border-border-table pt-2', totalPages.value > 1 ? 'pb-3' : 'pb-0'));
</script>

<template>
  <div class="flex w-full flex-col items-center gap-5">
    <section :aria-busy="props.isLoading || undefined" :class="sectionClass">
      <!-- Toolbar -->
      <div class="flex w-full flex-col items-start gap-3 px-3 py-1 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex flex-col justify-center">
          <p class="text-body-medium whitespace-nowrap text-text-tertiary">搜索结果</p>
          <span v-if="props.isLoading" class="flex h-5 items-center">
            <MeiSkeleton shape="text" class="h-3.5 w-24" />
          </span>
          <p v-else class="text-body-medium whitespace-nowrap text-text-primary">共 {{ format.number(data.length) }} 位客户</p>
        </div>
        <div class="-mx-3 flex w-[calc(100%+1.5rem)] items-center gap-2.5 overflow-x-auto px-3 sm:mx-0 sm:w-auto sm:flex-wrap sm:justify-end sm:overflow-visible sm:px-0">
          <MeiSelect :model-value="priceFilter" aria-label="按价格筛选" class="shrink-0" popover-class-name="min-w-40" @update:model-value="onPriceFilter">
            <MeiSelectItem v-for="bucket in PRICE_BUCKETS" :key="bucket.id" :id="bucket.id" :text-value="bucket.label">{{ bucket.label }}</MeiSelectItem>
          </MeiSelect>
          <MeiSelect :model-value="productFilter" aria-label="按产品筛选" class="shrink-0" popover-class-name="min-w-40" @update:model-value="onProductFilter">
            <MeiSelectItem id="all" text-value="全部产品">全部产品</MeiSelectItem>
            <MeiSelectItem v-for="product in PRODUCTS" :key="product" :id="product" :text-value="product">{{ product }}</MeiSelectItem>
          </MeiSelect>
          <MeiSelect :model-value="regionFilter" aria-label="按地区筛选" class="shrink-0" popover-class-name="min-w-40" @update:model-value="onRegionFilter">
            <MeiSelectItem id="all" text-value="全部地区">全部地区</MeiSelectItem>
            <MeiSelectItem v-for="region in REGIONS" :key="region" :id="region" :text-value="region">{{ region }}</MeiSelectItem>
          </MeiSelect>
          <MeiInputBase
            aria-label="搜索客户"
            placeholder="搜索"
            :leading-icon="RiSearchLine"
            :value="query"
            field-class-name="min-w-[153px] flex-1 rounded-full bg-background-secondary-default sm:w-[153px] sm:min-w-0 sm:flex-none"
            class="text-body-medium"
            @input="onSearch"
          />
        </div>
      </div>

      <!-- Table -->
      <div class="mt-2">
        <MeiTable aria-label="客户" :size="density" selection-mode="none" class="min-w-[1000px]">
          <MeiTableHeader>
            <MeiTableColumn
              v-for="header in headers"
              :key="header.id"
              :id="header.id"
              :is-row-header="header.column.id === 'name'"
              :class="colWidths[header.column.id]"
            >
              <div v-if="header.column.id === 'name'" class="flex items-center gap-2">
                <MeiCheckbox
                  aria-label="全选本页客户"
                  :is-disabled="props.isLoading"
                  :is-selected="!props.isLoading && table.getIsAllPageRowsSelected()"
                  :is-indeterminate="!props.isLoading && table.getIsSomePageRowsSelected() && !table.getIsAllPageRowsSelected()"
                  @change="(selected) => table.toggleAllPageRowsSelected(Boolean(selected))"
                />
                <button type="button" class="flex cursor-pointer items-center gap-0.5" @click="sortHandler('name')?.($event)">
                  {{ header.column.columnDef.header }}
                  <ChevronSortDown
                    :class="cx('size-6 shrink-0 transition-[transform,color] duration-150', isSorted('name') === 'asc' && 'rotate-180', isSorted('name') ? 'text-text-secondary' : 'text-text-tertiary')"
                  />
                </button>
              </div>
              <button v-else-if="canSort(header.column.id)" type="button" class="flex cursor-pointer items-center gap-0.5" @click="sortHandler(header.column.id)?.($event)">
                {{ header.column.columnDef.header }}
                <ChevronSortDown
                  :class="cx('size-6 shrink-0 transition-[transform,color] duration-150', isSorted(header.column.id) === 'asc' && 'rotate-180', isSorted(header.column.id) ? 'text-text-secondary' : 'text-text-tertiary')"
                />
              </button>
              <template v-else>{{ header.column.columnDef.header }}</template>
            </MeiTableColumn>
          </MeiTableHeader>

          <MeiTableBody>
            <template v-if="props.isLoading">
              <!-- Cells carry no ids: a cell that shared one with a column would replace that column in the table. -->
              <MeiTableRow v-for="(widths, index) in loadingRows" :key="`loading-${index}`" :id="`loading-${index}`">
                <MeiTableCell :class="colWidths.name">
                  <div class="flex items-center gap-2">
                    <MeiSkeleton class="size-4 shrink-0 rounded-sm" />
                    <MeiSkeleton shape="circle" :class="cx('shrink-0', density === 'sm' ? 'size-5' : 'size-6')" />
                    <MeiSkeleton shape="text" :class="cx('h-3.5', widths.nameWidth)" />
                  </div>
                </MeiTableCell>
                <MeiTableCell :class="colWidths.purchase">
                  <MeiSkeleton :class="cx('rounded-2lg', density === 'sm' ? 'h-7 w-[132px]' : 'h-[38px] w-[142px]')" />
                </MeiTableCell>
                <MeiTableCell :class="colWidths.status">
                  <MeiSkeleton :class="cx('h-6 rounded-md', widths.statusWidth)" />
                </MeiTableCell>
                <MeiTableCell :class="colWidths.updatedTs">
                  <MeiSkeleton shape="text" class="h-3.5 w-[88px]" />
                </MeiTableCell>
                <MeiTableCell :class="colWidths.price">
                  <MeiSkeleton :class="cx('rounded-md', density === 'sm' ? 'h-6' : 'h-7', widths.priceWidth)" />
                </MeiTableCell>
                <MeiTableCell :class="colWidths.actions">
                  <div class="flex items-center justify-end gap-2.5">
                    <MeiSkeleton class="size-8 rounded-2lg" />
                    <MeiSkeleton class="size-8 rounded-2lg" />
                    <MeiSkeleton class="size-8 rounded-2lg" />
                  </div>
                </MeiTableCell>
              </MeiTableRow>
            </template>

            <template v-else-if="rows.length">
              <MeiTableRow
                v-for="row in rows"
                :key="row.id"
                :id="row.id"
                :class="rowClass(row.getIsSelected())"
                :style="rowStyle(row.getIsSelected())"
              >
                <!-- Customer name -->
                <MeiTableCell :class="colWidths.name">
                  <div class="flex min-w-0 items-center gap-2">
                    <MeiCheckbox :aria-label="`选择${row.original.name}`" :is-selected="row.getIsSelected()" @change="(selected) => row.toggleSelected(Boolean(selected))" />
                    <MeiAvatar v-if="row.original.avatar" :size="avatarSize" :src="row.original.avatar" alt="" />
                    <MeiAvatar v-else :size="avatarSize" :color="row.original.initialsColor" :initials="initialsOf(row.original.name)" />
                    <span class="truncate text-body-medium text-text-primary">{{ row.original.name }}</span>
                  </div>
                </MeiTableCell>
                <!-- Purchase -->
                <MeiTableCell :class="colWidths.purchase">
                  <MeiPurchaseSelect :value="row.original.purchase" :name="row.original.name" :size="density" />
                </MeiTableCell>
                <!-- Status -->
                <MeiTableCell :class="colWidths.status">
                  <MeiChip :variant="density === 'sm' ? 'caption' : 'bold'" :color="row.original.status.color">{{ row.original.status.label }}</MeiChip>
                </MeiTableCell>
                <!-- Last updated -->
                <MeiTableCell :class="colWidths.updatedTs">
                  <span class="whitespace-nowrap text-body-medium text-text-primary">{{ row.original.updated }}</span>
                </MeiTableCell>
                <!-- Price -->
                <MeiTableCell :class="colWidths.price">
                  <MeiChip :variant="density === 'sm' ? 'caption' : 'subtle'" color="gray">{{ formatPrice(row.original.price) }}</MeiChip>
                </MeiTableCell>
                <!-- Actions -->
                <MeiTableCell :class="colWidths.actions">
                  <MeiTableRowActions :name="row.original.name">
                    <MeiTooltipTrigger :delay="200">
                      <MeiIconButton :icon="RiDeleteBin6Line" size="small" aria-label="删除" />
                      <MeiTooltip size="md">删除</MeiTooltip>
                    </MeiTooltipTrigger>
                    <MeiTooltipTrigger :delay="200">
                      <MeiIconButton :icon="RiEditLine" size="small" aria-label="编辑" />
                      <MeiTooltip size="md">编辑</MeiTooltip>
                    </MeiTooltipTrigger>
                  </MeiTableRowActions>
                </MeiTableCell>
              </MeiTableRow>
            </template>

            <MeiTableRow v-else id="data-table-empty">
              <MeiTableCell :colspan="headers.length">
                <div class="flex h-40 items-center justify-center text-body-medium text-text-tertiary">没有符合筛选条件的客户。</div>
              </MeiTableCell>
            </MeiTableRow>
          </MeiTableBody>
        </MeiTable>
      </div>

      <!-- Pagination footer -->
      <div
        v-if="totalPages > 1"
        :inert="props.isLoading"
        :class="cx('border-t border-separator-border px-3 pt-3 transition-opacity duration-200', props.isLoading && 'opacity-50')"
      >
        <MeiPagination :page="pageIndex + 1" :total-pages="totalPages" @change="(p) => table.setPageIndex(p - 1)" />
      </div>
    </section>

    <MeiSegmentedControl
      v-if="props.showSizeToggle"
      :model-value="density"
      aria-label="表格密度"
      @update:model-value="(key) => { if (key === 'md' || key === 'sm') density = key; }"
    >
      <MeiSegmentedControlItem id="md">标准</MeiSegmentedControlItem>
      <MeiSegmentedControlItem id="sm">紧凑</MeiSegmentedControlItem>
    </MeiSegmentedControl>
  </div>
</template>
