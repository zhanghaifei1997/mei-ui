<script lang="ts">
/**
 * Ported from BoardUI 'components/application/data-grid/data-grid.tsx' (MIT).
 *
 * Spreadsheet-style grid with fixed-height row virtualization and source-owned
 * controls. The grid owns everything about the view — search, filters, column
 * visibility and widths, sorting, density, the active cell and its range, row
 * selection, edit history — while the rows themselves stay with the owner:
 * every change is emitted (`v-model:data`, or `@data-change` — upstream's
 * `onDataChange`), and without a listener the grid is read-only.
 *
 *   const columns: DataGridColumn<Account>[] = [
 *     { key: "account", header: "客户", width: 220 },
 *     { key: "stage", header: "阶段", type: "select", options: ["初步接触", "方案报价"] },
 *     { key: "seats", header: "席位数", type: "number", min: 0, summary: "sum" },
 *   ];
 *   <MeiDataGrid v-model:data="data" aria-label="客户" :columns="columns" :get-row-id="getRowId" />
 *
 * The component is typed through `mei-data-grid.ts`, which gives it a plain
 * generic constructor signature; see the note there for why.
 *
 * Keyboard: arrows move the active cell (Shift extends the range), Enter / F2
 * edit, Tab commits and moves, Escape cancels or clears the range, Ctrl/Cmd+Z
 * and +Y undo and redo, Ctrl/Cmd+A selects everything, and the clipboard
 * copies and pastes the range. Column headings sort; the separators beside
 * them resize with the pointer or the arrow keys.
 *
 * The first column freezes while there is room for it plus 96px of the next.
 * The active cell's outline travels between cells with a short glide (upstream
 * animates it with a shared layout spring; here a ghost of the outline makes
 * the same trip while the real outline waits at the destination).
 */
</script>

<script setup lang="ts" generic="T extends object">
import { computed, getCurrentInstance, nextTick, onMounted, onUnmounted, onUpdated, ref, shallowRef, useAttrs, useId, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { useMediaQuery } from '@vueuse/core';
import MeiButton from '@/base/buttons/mei-button.vue';
import { buttonStyles } from '@/base/buttons/button-styles';
import MeiCloseButton from '@/base/buttons/mei-close-button.vue';
import MeiCheckbox from '@/base/checkbox/mei-checkbox.vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import MeiInput from '@/base/input/mei-input.vue';
import MeiTooltip from '@/base/tooltip/mei-tooltip.vue';
import MeiTooltipTrigger from '@/base/tooltip/mei-tooltip-trigger.vue';
import { useDirection } from '@/foundations/direction/direction';
import { useFormat } from '@/foundations/format';
import {
  RiArrowDownLine,
  RiArrowGoBackLine,
  RiArrowGoForwardLine,
  RiArrowUpLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiDownload2Line,
  RiFileCopyLine,
  RiFilter3Line,
  RiLayoutColumnLine,
  RiLayoutRowLine,
  RiSearchLine,
} from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import { applyGridEdits, columnLetter, parseGridClipboard, parseGridValue, serializeGridRows } from './data-grid-utils';
import type { GridCell, GridEdit } from './data-grid-utils';
import type { DataGridColumn, DataGridProps } from './data-grid-types';
import { COMPACT_MENU_ITEM, GRID_MENU_TRIGGER, NEUTRAL_BUTTON } from './data-grid-styles';
import { MeiGridCellContent } from './mei-grid-cell-content';
import MeiGridEditor from './mei-grid-editor.vue';
import MeiGridFilters from './mei-grid-filters.vue';
import MeiGridScrollFade from './mei-grid-scroll-fade.vue';

defineOptions({ name: 'MeiDataGrid', inheritAttrs: false });

type Range = { anchor: GridCell; focus: GridCell };
type Bounds = { top: number; bottom: number; start: number; end: number };
type GridTransactionOf<T> = { type: 'edit'; edits: GridEdit<T>[] } | { type: 'delete'; rows: { row: T; index: number }[] };
type SortState = { key: string; descending: boolean } | null;

const GUTTER = 48;
const OVERSCAN = 4;

const props = withDefaults(defineProps<DataGridProps<T>>(), {
  ariaLabel: '数据表格',
  height: 396,
  exportFileName: 'data-grid.csv',
  emptyState: '没有匹配的行。换个关键词搜索，或清除筛选。',
});
// Declared inline, in the tuple syntax: the SFC compiler reads the event names
// off this call to build the runtime `emits` option, and it cannot resolve an
// interface imported from another file.
const emit = defineEmits<{ 'update:data': [data: T[]]; dataChange: [data: T[]] }>();
const slots = defineSlots<{ emptyState?: () => unknown }>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

// The grid edits only for an owner who takes its data back. A declared emit's
// listener never reaches `attrs`, so it is read off the vnode's props instead —
// refreshed after every re-render, since a listener can come and go with one.
const instance = getCurrentInstance();
const editable = ref(false);
const syncEditable = () => {
  const listeners = (instance?.vnode.props ?? {}) as Record<string, unknown>;
  editable.value = Boolean(listeners['onUpdate:data'] ?? listeners.onDataChange);
};
syncEditable();
onUpdated(syncEditable);
const publish = (next: T[]) => {
  emit('update:data', next);
  emit('dataChange', next);
};

const direction = useDirection();
const format = useFormat();
const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
const id = useId();

const gridRef = ref<HTMLDivElement | null>(null);
const bodyRef = ref<HTMLDivElement | null>(null);
const headerRef = ref<HTMLDivElement | null>(null);
const summaryRef = ref<HTMLDivElement | null>(null);
const contentRef = ref<HTMLDivElement | null>(null);

/* ------------------------------------------------------------------ state */

const query = ref('');
const filters = ref<Record<string, string>>({});
const hidden = shallowRef<Set<string>>(new Set());
const widths = ref<Record<string, number>>({});
const sort = ref<SortState>(null);
const compact = ref(false);
const scrollTop = ref(0);
const viewportWidth = ref(0);

function initialRange(): Range | null {
  if (!props.data.length || !props.columns.length) return null;
  const cell = { rowId: props.getRowId(props.data[0]!), columnKey: props.columns[0]!.key };
  return { anchor: cell, focus: cell };
}
const range = shallowRef<Range | null>(initialRange());
const selectedRows = shallowRef<Set<string>>(new Set());
const editing = shallowRef<GridCell | null>(null);
const history = shallowRef<{ undo: GridTransactionOf<T>[]; redo: GridTransactionOf<T>[] }>({ undo: [], redo: [] });
const message = ref('');
const errorMessage = ref('');

const rowHeight = computed(() => (compact.value ? 36 : 44));

let observer: ResizeObserver | null = null;
onMounted(() => {
  const body = bodyRef.value;
  if (!body) return;
  observer = new ResizeObserver(([entry]) => {
    viewportWidth.value = entry?.contentRect.width ?? 0;
  });
  observer.observe(body);
});
onUnmounted(() => observer?.disconnect());

/* --------------------------------------------------------------- derived */

const visibleColumns = computed(() => props.columns.filter((column) => !hidden.value.has(column.key)));

const rows = computed(() => {
  const search = query.value.trim().toLowerCase();
  const filtered = props.data.filter(
    (row) =>
      (!search || props.columns.some((column) => String(row[column.key] ?? '').toLowerCase().includes(search))) &&
      props.columns.every((column) => filters.value[column.key] === undefined || String(row[column.key] ?? '') === filters.value[column.key]),
  );
  const currentSort = sort.value;
  if (!currentSort) return filtered;
  const key = currentSort.key as keyof T;
  return filtered.sort((a, b) => {
    const left = a[key];
    const right = b[key];
    const result =
      typeof left === 'number' && typeof right === 'number' ? left - right : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true });
    return currentSort.descending ? -result : result;
  });
});

const rowIndices = computed(() => new Map(rows.value.map((row, index) => [props.getRowId(row), index])));
const columnIndices = computed(() => new Map<string, number>(visibleColumns.value.map((column, index) => [column.key, index])));

const bounds = computed<Bounds | null>(() => {
  const current = range.value;
  if (!current) return null;
  const a = rowIndices.value.get(current.anchor.rowId);
  const b = rowIndices.value.get(current.focus.rowId);
  const c = columnIndices.value.get(current.anchor.columnKey as string);
  const d = columnIndices.value.get(current.focus.columnKey as string);
  if (a === undefined || b === undefined || c === undefined || d === undefined) return null;
  return { top: Math.min(a, b), bottom: Math.max(a, b), start: Math.min(c, d), end: Math.max(c, d) };
});

const columnWidths = computed(() => visibleColumns.value.map((column) => widths.value[column.key] ?? column.width ?? 160));
const freezeFirstColumn = computed(() => viewportWidth.value === 0 || viewportWidth.value >= GUTTER + (columnWidths.value[0] ?? 0) + 96);
const totalWidth = computed(() => GUTTER + columnWidths.value.reduce((sum, width) => sum + width, 0));
const rowStyle = computed<CSSProperties>(() => ({
  gridTemplateColumns: `${GUTTER}px ${columnWidths.value.map((width) => `${width}px`).join(' ')}`,
  width: `${totalWidth.value}px`,
  minWidth: '100%',
}));

const firstRow = computed(() => Math.max(0, Math.floor(scrollTop.value / rowHeight.value) - OVERSCAN));
const lastRow = computed(() => Math.min(rows.value.length, Math.ceil((scrollTop.value + props.height) / rowHeight.value) + OVERSCAN));
const windowedRows = computed(() => rows.value.slice(firstRow.value, lastRow.value));

const filterCount = computed(() => Object.keys(filters.value).length);
const visibleSelected = computed(() => rows.value.reduce((count, row) => count + Number(selectedRows.value.has(props.getRowId(row))), 0));

const filterColumns = computed(() => props.columns.filter((column) => column.filterable || column.type === 'select'));
const filterOptions = computed(() =>
  Object.fromEntries(
    props.columns
      .filter((column) => column.filterable || column.type === 'select')
      .map((column) => [column.key, column.options ?? Array.from(new Set(props.data.map((row) => String(row[column.key] ?? '')))).sort()]),
  ),
);

const summaries = computed<Record<string, number | null>>(() =>
  Object.fromEntries(
    visibleColumns.value.map((column) => {
      if (!column.summary) return [column.key, null];
      const values = rows.value
        .map((row) => row[column.key] as unknown)
        .filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
      const sum = values.reduce((total, value) => total + value, 0);
      return [column.key, column.summary === 'count' ? rows.value.length : column.summary === 'average' ? (values.length ? sum / values.length : null) : sum];
    }),
  ),
);

const selectionStats = computed(() => {
  const box = bounds.value;
  if (!box) return { count: 0, sum: null as number | null, average: null as number | null };
  let count = 0;
  let sum = 0;
  let numbers = 0;
  for (let r = box.top; r <= box.bottom; r++) {
    for (let c = box.start; c <= box.end; c++) {
      const value = rows.value[r]![visibleColumns.value[c]!.key];
      if (value !== null && value !== undefined && value !== '') count++;
      if (typeof value === 'number' && Number.isFinite(value)) {
        sum += value;
        numbers++;
      }
    }
  }
  return { count, sum: numbers ? sum : null, average: numbers ? sum / numbers : null };
});

const focusRow = computed(() => (range.value ? rowIndices.value.get(range.value.focus.rowId) : undefined));
const focusColumn = computed(() => (range.value ? columnIndices.value.get(range.value.focus.columnKey as string) : undefined));

// A frozen first column would cover its own cells once the body is scrolled sideways
watch([freezeFirstColumn, focusColumn], ([frozen, column]) => {
  if (!frozen && column === 0 && bodyRef.value) bodyRef.value.scrollLeft = 0;
});

const cellId = (r: number, c: number) => `${id}-cell-${r}-${c}`;
const activeId = computed(() =>
  focusRow.value !== undefined && focusColumn.value !== undefined && focusRow.value >= firstRow.value && focusRow.value < lastRow.value
    ? cellId(focusRow.value, focusColumn.value)
    : undefined,
);
const selectionAddress = computed(() => {
  const box = bounds.value;
  if (!box) return '—';
  const end = box.top !== box.bottom || box.start !== box.end ? `:${columnLetter(box.end)}${box.bottom + 1}` : '';
  return `${columnLetter(box.start)}${box.top + 1}${end}`;
});

const alignEnd = (column: DataGridColumn<T>) => column.align === 'end' || (column.align === undefined && column.type === 'number');
const formatStat = (value: number | null | undefined) => (value === null || value === undefined ? '—' : format.number(value, { maximumFractionDigits: 1 }));
const summaryValue = (column: DataGridColumn<T>) => summaries.value[column.key] ?? null;
const columnWidthAt = (c: number) => columnWidths.value[c] ?? 0;

/* --------------------------------------------------------------- actions */

function resetScroll() {
  if (bodyRef.value) bodyRef.value.scrollTop = 0;
  scrollTop.value = 0;
  editing.value = null;
  errorMessage.value = '';
}

function selectCell(r: number, c: number, extend = false) {
  if (!rows.value.length || !visibleColumns.value.length) return;
  const row = Math.max(0, Math.min(rows.value.length - 1, r));
  const col = Math.max(0, Math.min(visibleColumns.value.length - 1, c));
  const cell = { rowId: props.getRowId(rows.value[row]!), columnKey: visibleColumns.value[col]!.key };
  const previous = range.value;
  range.value = { anchor: extend && previous && bounds.value ? previous.anchor : cell, focus: cell };
  errorMessage.value = '';
  gridRef.value?.focus({ preventScroll: true });

  const body = bodyRef.value;
  if (!body) return;
  const top = row * rowHeight.value;
  if (top < body.scrollTop) body.scrollTop = top;
  else if (top + rowHeight.value > body.scrollTop + body.clientHeight) body.scrollTop = top + rowHeight.value - body.clientHeight;
  if (col > 0 || !freezeFirstColumn.value) {
    const start = GUTTER + columnWidths.value.slice(0, col).reduce((sum, width) => sum + width, 0);
    const offset = Math.abs(body.scrollLeft);
    const frozenWidth = GUTTER + (freezeFirstColumn.value ? columnWidths.value[0]! : 0);
    const sign = direction.value === 'rtl' ? -1 : 1;
    const width = columnWidths.value[col]!;
    if (start < offset + frozenWidth) body.scrollLeft = sign * Math.max(0, start - frozenWidth);
    else if (start + width > offset + body.clientWidth) body.scrollLeft = sign * (start + width - body.clientWidth);
  }
}

function commitEdits(edits: GridEdit<T>[]) {
  if (!editable.value || !edits.length) return;
  publish(applyGridEdits(props.data, props.getRowId, edits));
  const previous = history.value;
  history.value = { undo: [...previous.undo.slice(-99), { type: 'edit', edits }], redo: [] };
  message.value = `已更新 ${format.number(edits.length)} 个单元格。`;
  errorMessage.value = '';
}

function travelHistory(undo: boolean) {
  const source = undo ? history.value.undo : history.value.redo;
  const transaction = source.at(-1);
  if (!transaction || !editable.value) return;
  // External updates must not be overwritten by an old local history entry.
  const current = new Map(props.data.map((row) => [props.getRowId(row), row]));
  const stale = transaction.type === 'edit'
    ? transaction.edits.some((edit) => {
        const row = current.get(edit.rowId);
        return !row || !Object.is(row[edit.key], undo ? edit.after : edit.before);
      })
    : transaction.rows.some(({ row }) => (undo ? current.has(props.getRowId(row)) : current.get(props.getRowId(row)) !== row));
  if (stale) {
    history.value = { undo: [], redo: [] };
    message.value = '数据已在表格之外被修改，撤销历史已清空。';
    return;
  }
  if (transaction.type === 'edit') publish(applyGridEdits(props.data, props.getRowId, transaction.edits, undo));
  else if (undo) {
    const next = [...props.data];
    for (const { row, index } of transaction.rows) next.splice(Math.min(index, next.length), 0, row);
    publish(next);
  } else {
    const removed = new Set(transaction.rows.map(({ row }) => props.getRowId(row)));
    publish(props.data.filter((row) => !removed.has(props.getRowId(row))));
  }
  const previous = history.value;
  history.value = undo
    ? { undo: previous.undo.slice(0, -1), redo: [...previous.redo, transaction] }
    : { undo: [...previous.undo, transaction], redo: previous.redo.slice(0, -1) };
  editing.value = null;
  message.value = undo ? '已撤销修改。' : '已重做修改。';
  errorMessage.value = '';
}

function startEditing(r: number = focusRow.value ?? 0, c: number = focusColumn.value ?? 0) {
  const column = visibleColumns.value[c];
  if (!editable.value || !rows.value[r] || !column || column.editable === false) return;
  selectCell(r, c);
  editing.value = { rowId: props.getRowId(rows.value[r]!), columnKey: column.key };
  message.value = '';
}

function commitCell(row: T, column: DataGridColumn<T>, text: string, move?: number) {
  try {
    const value = parseGridValue(text, column);
    const error = column.validate?.(value, row);
    if (error) throw new Error(error);
    if (!Object.is(row[column.key], value)) {
      commitEdits([{ rowId: props.getRowId(row), key: column.key, before: row[column.key], after: value as T[keyof T] }]);
    }
    editing.value = null;
    if (move) {
      const r = rowIndices.value.get(props.getRowId(row)) ?? 0;
      const c = columnIndices.value.get(column.key) ?? 0;
      if (Math.abs(move) === 2) {
        const next = Math.max(0, r * visibleColumns.value.length + c + (move > 0 ? 1 : -1));
        selectCell(Math.floor(next / visibleColumns.value.length), next % visibleColumns.value.length);
      } else selectCell(r + move, c);
    } else gridRef.value?.focus({ preventScroll: true });
    return true;
  } catch (error) {
    const detail = `${column.header}：${error instanceof Error ? error.message : '请输入有效的值。'}`;
    message.value = detail;
    errorMessage.value = detail;
    return false;
  }
}

function cancelEdit() {
  editing.value = null;
  errorMessage.value = '';
  gridRef.value?.focus({ preventScroll: true });
}

function keyDown(event: KeyboardEvent) {
  if (event.target !== gridRef.value || editing.value) return;
  const command = event.ctrlKey || event.metaKey;
  if (command && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    travelHistory(!event.shiftKey);
    return;
  }
  if (command && event.key.toLowerCase() === 'y') {
    event.preventDefault();
    travelHistory(false);
    return;
  }
  if (command && event.key.toLowerCase() === 'a') {
    event.preventDefault();
    if (rows.value.length && visibleColumns.value.length) {
      range.value = {
        anchor: { rowId: props.getRowId(rows.value[0]!), columnKey: visibleColumns.value[0]!.key },
        focus: { rowId: props.getRowId(rows.value[rows.value.length - 1]!), columnKey: visibleColumns.value[visibleColumns.value.length - 1]!.key },
      };
    }
    return;
  }
  if (event.key === 'Enter' || event.key === 'F2') {
    event.preventDefault();
    startEditing();
    return;
  }
  if (event.key === 'Escape') {
    range.value = null;
    return;
  }
  let r = focusRow.value ?? 0;
  let c = focusColumn.value ?? 0;
  const rtl = direction.value === 'rtl';
  if (event.key === 'ArrowUp') r--;
  else if (event.key === 'ArrowDown') r++;
  else if (event.key === 'ArrowLeft') c += rtl ? 1 : -1;
  else if (event.key === 'ArrowRight') c += rtl ? -1 : 1;
  else if (event.key === 'PageDown') r += Math.floor(props.height / rowHeight.value);
  else if (event.key === 'PageUp') r -= Math.floor(props.height / rowHeight.value);
  else if (event.key === 'Home') {
    c = 0;
    if (command) r = 0;
  } else if (event.key === 'End') {
    c = visibleColumns.value.length - 1;
    if (command) r = rows.value.length - 1;
  } else return;
  event.preventDefault();
  selectCell(r, c, event.shiftKey);
}

function copy(event: ClipboardEvent) {
  const box = bounds.value;
  if (event.target !== gridRef.value || !box || editing.value) return;
  event.preventDefault();
  const cells = rows.value.slice(box.top, box.bottom + 1).map((row) => visibleColumns.value.slice(box.start, box.end + 1).map((column) => row[column.key]));
  event.clipboardData?.setData('text/plain', serializeGridRows(cells, '\t'));
  message.value = `已复制 ${format.number((box.bottom - box.top + 1) * (box.end - box.start + 1))} 个单元格。`;
}

function paste(event: ClipboardEvent) {
  const box = bounds.value;
  if (event.target !== gridRef.value || !editable.value || !box || editing.value) return;
  event.preventDefault();
  const matrix = parseGridClipboard(event.clipboardData?.getData('text/plain') ?? '');
  const edits: GridEdit<T>[] = [];
  try {
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r]!.length; c++) {
        const row = rows.value[box.top + r];
        const column = visibleColumns.value[box.start + c];
        if (!row || !column) throw new Error('粘贴的内容超出了表格范围。');
        if (column.editable === false) throw new Error(`${column.header}列是只读的。`);
        const value = parseGridValue(matrix[r]![c]!, column);
        const error = column.validate?.(value, row);
        if (error) throw new Error(`${column.header}：${error}`);
        if (!Object.is(row[column.key], value)) edits.push({ rowId: props.getRowId(row), key: column.key, before: row[column.key], after: value as T[keyof T] });
      }
    }
    commitEdits(edits);
  } catch (error) {
    const detail = `已取消粘贴。${error instanceof Error ? error.message : '请输入有效的值。'}`;
    message.value = detail;
    errorMessage.value = detail;
  }
}

function exportCsv() {
  const exportRows = visibleSelected.value ? rows.value.filter((row) => selectedRows.value.has(props.getRowId(row))) : rows.value;
  const csv = serializeGridRows([visibleColumns.value.map((column) => column.header), ...exportRows.map((row) => visibleColumns.value.map((column) => row[column.key]))]);
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = props.exportFileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  message.value = `已导出 ${format.number(exportRows.length)} 行。`;
}

function toggleRow(rowId: string, selected: boolean) {
  const next = new Set(selectedRows.value);
  if (selected) next.add(rowId);
  else next.delete(rowId);
  selectedRows.value = next;
}

function toggleAllRows(selected: boolean) {
  const next = new Set(selectedRows.value);
  for (const row of rows.value) {
    const rowId = props.getRowId(row);
    if (selected) next.add(rowId);
    else next.delete(rowId);
  }
  selectedRows.value = next;
}

async function copySelectedRows() {
  const selected = rows.value.filter((row) => selectedRows.value.has(props.getRowId(row)));
  try {
    await navigator.clipboard.writeText(serializeGridRows(selected.map((row) => visibleColumns.value.map((column) => row[column.key])), '\t'));
    message.value = `已复制 ${format.number(selected.length)} 行。`;
    errorMessage.value = '';
  } catch {
    errorMessage.value = '无法复制行。请允许访问剪贴板后重试。';
  }
}

function deleteSelectedRows() {
  if (!editable.value || !visibleSelected.value) return;
  const removed = new Set(rows.value.filter((row) => selectedRows.value.has(props.getRowId(row))).map(props.getRowId));
  const deleted = props.data.flatMap((row, index) => (removed.has(props.getRowId(row)) ? [{ row, index }] : []));
  publish(props.data.filter((row) => !removed.has(props.getRowId(row))));
  const previous = history.value;
  history.value = { undo: [...previous.undo.slice(-99), { type: 'delete', rows: deleted }], redo: [] };
  selectedRows.value = new Set([...selectedRows.value].filter((rowId) => !removed.has(rowId)));
  const current = range.value;
  if (current && (removed.has(current.anchor.rowId) || removed.has(current.focus.rowId))) range.value = null;
  editing.value = null;
  errorMessage.value = '';
  message.value = `已删除 ${format.number(deleted.length)} 行。`;
}

function resizeColumn(key: string, width: number) {
  widths.value = { ...widths.value, [key]: Math.max(96, Math.min(480, width)) };
}

function toggleColumn(key: string, selected: boolean) {
  const next = new Set(hidden.value);
  if (selected) next.delete(key);
  else next.add(key);
  hidden.value = next;
  editing.value = null;
}

function toggleSort(column: DataGridColumn<T>) {
  const previous = sort.value;
  sort.value = previous?.key === column.key ? (previous.descending ? null : { key: column.key, descending: true }) : { key: column.key, descending: false };
  resetScroll();
}

const startResize = (event: PointerEvent, key: string, width: number) => {
  event.preventDefault();
  const handle = event.currentTarget as HTMLElement;
  const startX = event.clientX;
  handle.setPointerCapture(event.pointerId);
  const sign = direction.value === 'rtl' ? -1 : 1;
  const move = (next: PointerEvent) => resizeColumn(key, width + (next.clientX - startX) * sign);
  const stop = () => {
    handle.removeEventListener('pointermove', move);
    handle.removeEventListener('lostpointercapture', stop);
  };
  handle.addEventListener('pointermove', move);
  handle.addEventListener('lostpointercapture', stop);
};

function onResizeKeydown(event: KeyboardEvent, key: string, width: number) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  event.stopPropagation();
  const forward = event.key === (direction.value === 'rtl' ? 'ArrowLeft' : 'ArrowRight');
  resizeColumn(key, width + (forward ? 16 : -16));
}

function onBodyScroll(event: Event) {
  const body = event.currentTarget as HTMLElement;
  scrollTop.value = body.scrollTop;
  if (headerRef.value) headerRef.value.scrollLeft = body.scrollLeft;
  if (summaryRef.value) summaryRef.value.scrollLeft = body.scrollLeft;
}

/* --------------------------------------------- the travelling outline */

const HIGHLIGHT = '[data-grid-highlight]';
const HIGHLIGHT_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const ghostRef = ref<HTMLElement | null>(null);
const ringHidden = ref(false);
let fromBox: Box | null = null;
let ghostTimer: ReturnType<typeof setTimeout> | undefined;

type Box = { top: number; left: number; width: number; height: number };

/** An element's box in the content layer's coordinates. */
function boxOf(element: HTMLElement, content: HTMLElement): Box {
  const rect = element.getBoundingClientRect();
  const origin = content.getBoundingClientRect();
  return { top: rect.top - origin.top, left: rect.left - origin.left, width: rect.width, height: rect.height };
}

const cssBox = (box: Box): CSSProperties => ({ top: `${box.top}px`, left: `${box.left}px`, width: `${box.width}px`, height: `${box.height}px` });

// Before the DOM updates: where the outline is now (the ghost's, if it is still travelling)
watch([focusRow, focusColumn], () => {
  const content = contentRef.value;
  if (!content) return;
  const source = ringHidden.value && ghostRef.value ? ghostRef.value : content.querySelector<HTMLElement>(HIGHLIGHT);
  fromBox = source ? boxOf(source, content) : null;
  clearTimeout(ghostTimer);
});

// After: where it landed. The real outline waits there, invisible, while the ghost glides across.
watch([focusRow, focusColumn], async () => {
  if (!fromBox || reducedMotion.value) return;
  await nextTick();
  const content = contentRef.value;
  const ring = content?.querySelector<HTMLElement>(HIGHLIGHT);
  const ghost = ghostRef.value;
  if (!content || !ring || !ghost) return;
  const toBox = boxOf(ring, content);
  const start = fromBox;
  ringHidden.value = true;
  ghost.style.transition = 'none';
  Object.assign(ghost.style, cssBox(start));
  // Flush the start position so the move below transitions rather than jumps
  void ghost.offsetWidth;
  ghost.style.transition = ['top', 'left', 'width', 'height'].map((property) => `${property} 200ms ${HIGHLIGHT_EASE}`).join(', ');
  Object.assign(ghost.style, cssBox(toBox));
  ghostTimer = setTimeout(() => {
    ringHidden.value = false;
    fromBox = null;
  }, 220);
});

onUnmounted(() => clearTimeout(ghostTimer));

/* ------------------------------------------------------------- templates */

const stickyStyle = (c: number): CSSProperties | undefined => (c === 0 && freezeFirstColumn.value ? { insetInlineStart: GUTTER } : undefined);
// Isolate content layers so scrolling text and editors stay below frozen cells.
const cellClass = (c: number) =>
  cx('relative isolate flex min-w-0 items-center border-e border-border-table px-3 text-body-regular text-text-primary', c === 0 && freezeFirstColumn.value && 'sticky z-10 bg-background-primary-default');

const isCellSelected = (r: number, c: number) => {
  const box = bounds.value;
  return Boolean(box && r >= box.top && r <= box.bottom && c >= box.start && c <= box.end);
};

function onCellPointerDown(event: PointerEvent, r: number, c: number, isEditing: boolean) {
  if (isEditing || event.button !== 0) return;
  // Touch keeps native swipe scrolling; clicking still selects the cell.
  if (event.pointerType === 'mouse') event.preventDefault();
  selectCell(r, c, event.shiftKey);
}

function onCellPointerEnter(event: PointerEvent, r: number, c: number) {
  if (event.pointerType === 'mouse' && event.buttons === 1 && !editing.value) selectCell(r, c, true);
}

const allRowsSelected = computed(() => rows.value.length > 0 && visibleSelected.value === rows.value.length);
const someRowsSelected = computed(() => visibleSelected.value > 0 && visibleSelected.value < rows.value.length);

const rootClasses = computed(() =>
  cx('w-full min-w-0 overflow-hidden rounded-2xl border border-border-button-default bg-background-primary-default', attrs.class as string | undefined),
);
</script>

<template>
  <div v-bind="restAttrs" :dir="direction" data-data-grid :class="rootClasses">
    <div data-grid-toolbar class="grid border-b border-border-table px-2 py-[7px]">
      <!-- The default and the selection toolbar take turns in the same grid cell -->
      <Transition name="mei-grid-toolbar">
        <div v-if="visibleSelected > 0" key="selection" data-grid-toolbar-content class="col-start-1 row-start-1 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div class="flex min-h-10 min-w-0 items-center gap-2">
            <span class="text-body-medium text-text-primary">已选择 {{ format.number(visibleSelected) }} 行</span>
            <MeiTooltipTrigger>
              <MeiCloseButton size="2xs" aria-label="取消选择行" @click="selectedRows = new Set()" />
              <MeiTooltip>取消选择行</MeiTooltip>
            </MeiTooltipTrigger>
          </div>
          <div class="ms-auto flex items-center gap-1.5">
            <MeiTooltipTrigger>
              <MeiButton variant="secondary" size="small" icon-only :leading-icon="RiDeleteBinLine" aria-label="删除所选行" :disabled="!editable" @click="deleteSelectedRows" />
              <MeiTooltip>删除所选行</MeiTooltip>
            </MeiTooltipTrigger>
            <MeiTooltipTrigger>
              <MeiButton variant="secondary" size="small" icon-only :leading-icon="RiFileCopyLine" aria-label="复制所选行" @click="copySelectedRows" />
              <MeiTooltip>复制所选行</MeiTooltip>
            </MeiTooltipTrigger>
            <MeiTooltipTrigger>
              <MeiButton variant="secondary" size="small" icon-only :leading-icon="RiDownload2Line" aria-label="导出" @click="exportCsv" />
              <MeiTooltip>导出</MeiTooltip>
            </MeiTooltipTrigger>
          </div>
        </div>
        <div v-else key="default" data-grid-toolbar-content class="col-start-1 row-start-1 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div class="order-1 flex min-h-10 shrink-0 flex-col justify-center">
            <span class="whitespace-nowrap text-body-medium text-text-tertiary">搜索结果</span>
            <span data-grid-row-count class="whitespace-nowrap text-body-medium text-text-primary">共 {{ format.number(rows.length) }} 行</span>
          </div>
          <div class="order-3 ms-auto flex basis-full flex-wrap items-center justify-end gap-1.5 sm:order-2 sm:basis-auto sm:flex-1 sm:flex-nowrap">
            <MeiTooltipTrigger>
              <MeiButton variant="secondary" size="small" icon-only :leading-icon="RiArrowGoBackLine" aria-label="撤销编辑" :disabled="!history.undo.length || !editable" @click="travelHistory(true)" />
              <MeiTooltip>撤销</MeiTooltip>
            </MeiTooltipTrigger>
            <MeiTooltipTrigger>
              <MeiButton variant="secondary" size="small" icon-only :leading-icon="RiArrowGoForwardLine" aria-label="重做编辑" :disabled="!history.redo.length || !editable" @click="travelHistory(false)" />
              <MeiTooltip>重做</MeiTooltip>
            </MeiTooltipTrigger>
            <div class="mx-1 h-5 w-px bg-separator-border" />
            <MeiDropdown>
              <MeiTooltipTrigger>
                <MeiDropdownTrigger aria-label="筛选" :class="cx(GRID_MENU_TRIGGER, 'relative overflow-visible')">
                  <RiFilter3Line :class="buttonStyles.icon.small" aria-hidden="true" />
                  <span v-if="filterCount" aria-hidden="true" class="absolute -end-1 -top-1 flex size-4 items-center justify-center rounded-full bg-accent-100 text-caption-1-semibold text-accent-700">{{ filterCount }}</span>
                </MeiDropdownTrigger>
                <MeiTooltip>筛选</MeiTooltip>
              </MeiTooltipTrigger>
              <MeiDropdownPopover aria-label="筛选行" panel-class-name="w-72 p-1" dialog-class-name="gap-0.5">
                <MeiGridFilters :columns="filterColumns" :options="filterOptions" :filters="filters" @change="(next) => { filters = next; resetScroll(); }" />
              </MeiDropdownPopover>
            </MeiDropdown>
            <MeiDropdown>
              <MeiTooltipTrigger>
                <MeiDropdownTrigger aria-label="列" :class="cx(GRID_MENU_TRIGGER, 'relative overflow-visible')">
                  <RiLayoutColumnLine :class="buttonStyles.icon.small" aria-hidden="true" />
                </MeiDropdownTrigger>
                <MeiTooltip>列</MeiTooltip>
              </MeiTooltipTrigger>
              <MeiDropdownPopover aria-label="显示的列" panel-class-name="p-1" dialog-class-name="gap-0.5">
                <MeiDropdownGroup label="显示的列">
                  <MeiCheckbox
                    v-for="column in props.columns"
                    :key="column.key"
                    :is-selected="!hidden.has(column.key)"
                    :is-disabled="!hidden.has(column.key) && visibleColumns.length === 1"
                    class="rounded-lg px-2 py-1.5 hover:bg-background-secondary-hover"
                    @change="(selected) => toggleColumn(column.key, selected)"
                  >
                    {{ column.header }}
                  </MeiCheckbox>
                </MeiDropdownGroup>
              </MeiDropdownPopover>
            </MeiDropdown>
            <MeiDropdown>
              <MeiTooltipTrigger>
                <MeiDropdownTrigger aria-label="行密度" :class="cx(GRID_MENU_TRIGGER, 'relative overflow-visible')">
                  <RiLayoutRowLine :class="buttonStyles.icon.small" aria-hidden="true" />
                </MeiDropdownTrigger>
                <MeiTooltip>行密度</MeiTooltip>
              </MeiTooltipTrigger>
              <MeiDropdownPopover aria-label="行密度" panel-class-name="w-48 p-1" dialog-class-name="gap-0.5">
                <MeiDropdownGroup>
                  <MeiDropdownItem v-for="dense in [false, true]" :key="String(dense)" :class="COMPACT_MENU_ITEM" :selected="compact === dense" @select="compact = dense; resetScroll()">
                    <span class="flex-1">{{ dense ? '紧凑' : '宽松' }}</span>
                    <RiCheckLine v-if="compact === dense" class="size-4" aria-hidden="true" />
                  </MeiDropdownItem>
                </MeiDropdownGroup>
              </MeiDropdownPopover>
            </MeiDropdown>
            <MeiTooltipTrigger>
              <MeiButton variant="secondary" size="small" icon-only :leading-icon="RiDownload2Line" aria-label="导出" :disabled="!rows.length" @click="exportCsv" />
              <MeiTooltip>导出</MeiTooltip>
            </MeiTooltipTrigger>
          </div>
          <MeiInput
            :aria-label="`搜索${props.ariaLabel}`"
            placeholder="搜索"
            :leading-icon="RiSearchLine"
            :model-value="query"
            class="order-2 ms-auto w-40 min-w-24 flex-1 sm:order-3 sm:w-56 sm:flex-none"
            field-class-name="rounded-full bg-background-secondary-default ring-0"
            @update:model-value="(value) => { query = value; resetScroll(); }"
          />
        </div>
      </Transition>
    </div>

    <div
      ref="gridRef"
      role="grid"
      :aria-label="props.ariaLabel"
      :aria-rowcount="rows.length + 1"
      :aria-colcount="visibleColumns.length + 1"
      aria-multiselectable="true"
      :aria-readonly="!editable"
      :aria-activedescendant="activeId"
      :aria-describedby="`${id}-instructions`"
      tabindex="0"
      class="outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring"
      @keydown="keyDown"
      @copy="copy"
      @paste="paste"
      @focus="(event) => { if (event.target === event.currentTarget && !range && rows.length) selectCell(0, 0); }"
    >
      <p :id="`${id}-instructions`" class="sr-only">
        用方向键移动，按住 Shift 加方向键选择单元格，Enter 或 F2 进入编辑。可用键盘复制、粘贴单元格。点击列标题排序，用方向键调整列宽。
      </p>

      <!-- Header -->
      <div ref="headerRef" role="rowgroup" class="overflow-hidden border-b border-border-table bg-background-secondary-default">
        <div role="row" aria-rowindex="1" class="grid h-10" :style="rowStyle">
          <div role="columnheader" aria-colindex="1" class="sticky start-0 z-20 flex items-center justify-center border-e border-border-table bg-background-secondary-default">
            <MeiCheckbox aria-label="全选筛选后的行" :is-selected="allRowsSelected" :is-indeterminate="someRowsSelected" :is-disabled="!rows.length" @change="toggleAllRows" />
          </div>
          <div
            v-for="(column, c) in visibleColumns"
            :key="column.key"
            role="columnheader"
            :aria-colindex="c + 2"
            :aria-sort="sort?.key === column.key ? (sort.descending ? 'descending' : 'ascending') : 'none'"
            :class="cx(cellClass(c), 'group bg-background-secondary-default px-0')"
            :style="stickyStyle(c)"
          >
            <button
              type="button"
              :class="cx('flex h-full min-w-0 flex-1 items-center gap-2 px-3 text-body-medium text-text-secondary outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring', alignEnd(column) && 'justify-end')"
              @click="toggleSort(column)"
            >
              <span class="truncate">{{ column.header }}</span>
              <RiArrowDownLine v-if="sort?.key === column.key && sort.descending" class="size-3.5 shrink-0" aria-hidden="true" />
              <RiArrowUpLine v-else-if="sort?.key === column.key" class="size-3.5 shrink-0" aria-hidden="true" />
            </button>
            <div
              role="separator"
              :aria-label="`调整${column.header}的列宽`"
              aria-orientation="vertical"
              aria-valuemin="96"
              aria-valuemax="480"
              :aria-valuenow="columnWidthAt(c)"
              tabindex="0"
              class="absolute inset-y-0 -end-1 z-20 w-2 cursor-col-resize outline-none hover:bg-accent-200 focus-visible:bg-accent-200"
              @dblclick="resizeColumn(column.key, column.width ?? 160)"
              @keydown="onResizeKeydown($event, column.key, columnWidthAt(c))"
              @pointerdown="startResize($event, column.key, columnWidthAt(c))"
            />
          </div>
        </div>
      </div>

      <!-- Body -->
      <div class="relative">
        <div
          ref="bodyRef"
          data-grid-scroll
          role="rowgroup"
          :style="{ height: `${props.height}px` }"
          class="overflow-auto overscroll-contain [scrollbar-width:thin]"
          @scroll="onBodyScroll"
        >
          <div
            ref="contentRef"
            class="relative"
            :style="{ height: rows.length ? `${rows.length * rowHeight}px` : `${props.height}px`, width: `${totalWidth}px`, minWidth: '100%' }"
          >
            <div
              v-for="(row, index) in windowedRows"
              :key="props.getRowId(row)"
              role="row"
              :aria-rowindex="firstRow + index + 2"
              :aria-selected="selectedRows.has(props.getRowId(row))"
              class="group/row absolute inset-x-0 grid border-b border-border-table"
              :style="{ ...rowStyle, top: `${(firstRow + index) * rowHeight}px`, height: `${rowHeight}px` }"
            >
              <div
                role="gridcell"
                aria-colindex="1"
                :class="cx('sticky start-0 z-20 flex items-center justify-center border-e border-border-table bg-background-primary-default text-caption-1-regular text-text-tertiary', selectedRows.has(props.getRowId(row)) && 'bg-background-secondary-default')"
              >
                <span aria-hidden="true" :class="cx('pointer-events-none group-hover/row:opacity-0 group-focus-within/row:opacity-0', selectedRows.has(props.getRowId(row)) && 'opacity-0')">{{ firstRow + index + 1 }}</span>
                <MeiCheckbox
                  :aria-label="`选择第 ${firstRow + index + 1} 行`"
                  :is-selected="selectedRows.has(props.getRowId(row))"
                  :class="cx('absolute opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100', selectedRows.has(props.getRowId(row)) && 'opacity-100')"
                  @change="(selected) => toggleRow(props.getRowId(row), selected)"
                />
              </div>
              <div
                v-for="(column, c) in visibleColumns"
                :id="cellId(firstRow + index, c)"
                :key="column.key"
                role="gridcell"
                :aria-colindex="c + 2"
                :aria-selected="isCellSelected(firstRow + index, c)"
                :aria-readonly="!editable || column.editable === false"
                :data-grid-cell="`${firstRow + index}:${c}`"
                :class="
                  cx(
                    cellClass(c),
                    'cursor-cell bg-background-primary-default transition-colors duration-150 ease-out motion-reduce:transition-none',
                    alignEnd(column) && 'justify-end text-end tabular-nums',
                    (isCellSelected(firstRow + index, c) || selectedRows.has(props.getRowId(row))) && 'bg-background-secondary-default',
                    range?.focus.rowId === props.getRowId(row) && range.focus.columnKey === column.key && !(c === 0 && freezeFirstColumn) && 'z-5',
                  )
                "
                :style="stickyStyle(c)"
                @pointerdown="onCellPointerDown($event, firstRow + index, c, editing?.rowId === props.getRowId(row) && editing.columnKey === column.key)"
                @pointerenter="onCellPointerEnter($event, firstRow + index, c)"
                @dblclick="startEditing(firstRow + index, c)"
              >
                <!-- Keep the moving outline transparent so it never masks another cell's text. -->
                <span
                  v-if="range?.focus.rowId === props.getRowId(row) && range.focus.columnKey === column.key"
                  aria-hidden="true"
                  data-grid-highlight
                  class="pointer-events-none absolute inset-0 ring-2 ring-inset ring-border-button-active"
                  :style="{ opacity: ringHidden ? 0 : undefined }"
                />
                <div
                  v-if="(editing?.rowId === props.getRowId(row) && editing.columnKey === column.key) || (range?.focus.rowId === props.getRowId(row) && range.focus.columnKey === column.key && column.type === 'select' && !!editable && column.editable !== false)"
                  class="absolute inset-0.5 z-10"
                >
                  <MeiGridEditor
                    :key="editing?.rowId === props.getRowId(row) && editing.columnKey === column.key ? 'editing' : 'selected'"
                    :column="column"
                    :row="row"
                    :auto-focus="editing?.rowId === props.getRowId(row) && editing.columnKey === column.key"
                    :on-commit="(text, move) => commitCell(row, column, text, move)"
                    :on-cancel="cancelEdit"
                  />
                </div>
                <span v-else class="relative z-10 truncate" :title="String(row[column.key] ?? '')">
                  <MeiGridCellContent v-if="column.format" :render="column.format" :value="row[column.key]" />
                  <template v-else>{{ String(row[column.key] ?? '') }}</template>
                </span>
              </div>
            </div>
            <div v-if="!rows.length" class="flex h-full items-center p-6 text-body-regular text-text-tertiary">
              <slot name="emptyState">{{ props.emptyState }}</slot>
            </div>
            <!-- The ghost of the active-cell outline, travelling between cells -->
            <span
              v-show="ringHidden"
              ref="ghostRef"
              aria-hidden="true"
              class="pointer-events-none absolute z-30 ring-2 ring-inset ring-border-button-active"
            />
          </div>
        </div>
        <MeiGridScrollFade :scroll-top="scrollTop" />
      </div>
    </div>

    <!-- Summaries -->
    <div ref="summaryRef" data-grid-summaries class="overflow-hidden border-t border-border-table">
      <div class="grid h-11" :style="rowStyle">
        <div class="sticky start-0 z-20 border-e border-border-table bg-background-primary-default" />
        <div
          v-for="(column, c) in visibleColumns"
          :key="column.key"
          :class="cx(cellClass(c), 'gap-2 text-body-regular text-text-tertiary', column.summary && 'justify-end text-end tabular-nums')"
          :style="stickyStyle(c)"
        >
          <template v-if="column.summary">
            <span>{{ column.summary === 'average' ? '平均' : column.summary === 'sum' ? '合计' : '计数' }}</span>
            <span class="text-body-medium text-text-primary">
              <MeiGridCellContent v-if="column.formatSummary && summaryValue(column) !== null" :render="column.formatSummary" :value="summaryValue(column) ?? 0" />
              <template v-else>{{ formatStat(summaryValue(column)) }}</template>
            </span>
          </template>
        </div>
      </div>
    </div>

    <!-- Status bar -->
    <div class="flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border-table px-4 py-2 text-body-regular text-text-tertiary">
      <div class="flex flex-wrap items-center gap-4">
        <span dir="ltr" class="min-w-8 text-body-medium text-text-primary">{{ selectionAddress }}</span>
        <span>计数 <span class="ms-1 text-text-primary">{{ format.number(selectionStats.count) }}</span></span>
        <template v-if="selectionStats.sum !== null">
          <span>合计 <span class="ms-1 text-text-primary">{{ formatStat(selectionStats.sum) }}</span></span>
          <span>平均 <span class="ms-1 text-text-primary">{{ formatStat(selectionStats.average) }}</span></span>
        </template>
        <span v-if="!editable">只读</span>
      </div>
      <span role="status" aria-live="polite" class="sr-only">{{ message }}</span>
    </div>
    <p v-if="errorMessage" role="alert" class="border-t border-border-table px-4 py-2 text-body-2-regular text-text-error-primary">{{ errorMessage }}</p>
  </div>
</template>
