import { computed, inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import type { ListKey } from '@/aria/listbox/list-navigation';

export type TableSelectionMode = 'none' | 'single' | 'multiple';

export interface SortDescriptor {
  column: ListKey;
  direction: 'ascending' | 'descending';
}

/** What a MeiTable shares with its header and rows. */
export interface TableContextValue {
  selectionMode: ComputedRef<TableSelectionMode>;
  selected: Ref<Set<ListKey>>;
  sortDescriptor: ComputedRef<SortDescriptor | undefined>;
  /** Ask for `column` to be sorted: flips its direction if it already is, ascending otherwise. */
  requestSort: (column: ListKey) => void;
  /** Row elements, in document order. */
  rows: Ref<HTMLElement[]>;
  registerRow: (element: HTMLElement) => void;
  unregisterRow: (element: HTMLElement) => void;
  /** The row that is in the tab order; every other row has `tabindex="-1"`. */
  focusedKey: Ref<ListKey | null>;
  focusRow: (key: ListKey, delta?: number) => void;
  select: (key: ListKey) => void;
}

export const TableContextKey: InjectionKey<TableContextValue> = Symbol('MeiTable');

export function provideTable(context: TableContextValue) {
  provide(TableContextKey, context);
}

/** The surrounding table, or `null` outside one. */
export function useTable(): TableContextValue | null {
  return inject(TableContextKey, null);
}

/** Element order within the document, for row-to-row keyboard navigation. */
export function byDocumentOrder(a: HTMLElement, b: HTMLElement) {
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}
