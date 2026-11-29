/**
 * Ported from BoardUI 'components/application/data-grid/data-grid.tsx' (types, MIT).
 * Split out of the SFC so the component's generic parameter can reference them.
 */

export interface DataGridColumn<T> {
  key: Extract<keyof T, string>;
  header: string;
  /** Width in pixels. Columns can also be resized with the pointer or keyboard. */
  width?: number;
  type?: 'text' | 'number' | 'select';
  options?: readonly string[];
  editable?: boolean;
  /** Adds an exact-value filter to the Filter menu. */
  filterable?: boolean;
  min?: number;
  max?: number;
  align?: 'start' | 'end';
  summary?: 'sum' | 'average' | 'count';
  /** How a cell renders its value; a string, or a Vue node. */
  format?: (value: T[keyof T]) => unknown;
  formatSummary?: (value: number) => unknown;
  /** Return an error message to reject an edit or an entire paste transaction. */
  validate?: (value: string | number, row: T) => string | undefined;
}

export interface DataGridProps<T extends object> {
  /** Accessible name of the grid — `aria-label` in a template. Default "数据表格". */
  ariaLabel?: string;
  data: readonly T[];
  columns: readonly DataGridColumn<T>[];
  /** Unique, stable identity; edits and selection survive sorting and filtering. */
  getRowId: (row: T) => string;
  height?: number;
  exportFileName?: string;
  /** Text of the empty state; the `empty-state` slot replaces it. */
  emptyState?: string;
}

/**
 * Every change is handed back through these, and only an owner who listens
 * gets an editable grid (`v-model:data`, or `@data-change` — upstream's
 * `onDataChange`). The owner is responsible for persisting the data.
 *
 * The tuple syntax on purpose: with the row type still generic, Vue's emit
 * typing cannot tell a callback signature from an argument tuple and would
 * take `(data: T[]) => any` itself for the argument.
 */
export interface DataGridEmits<T> {
  'update:data': [data: T[]];
  dataChange: [data: T[]];
}
