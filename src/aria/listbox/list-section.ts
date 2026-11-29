import { computed, inject, onScopeDispose, provide, shallowReactive, watchEffect, type ComputedRef, type InjectionKey } from 'vue';
import type { ListKey } from './list-navigation';

/**
 * Lets a section (a titled group of list rows) know when the query has
 * filtered out every one of its rows, so it can hide its heading too.
 * The section calls `provideListSection()`; each row inside calls
 * `reportToListSection(() => key, () => hidden)` from its setup.
 */
export interface ListSectionState {
  report: (key: ListKey, hidden: boolean) => void;
  forget: (key: ListKey) => void;
}

export const ListSectionKey: InjectionKey<ListSectionState> = Symbol('MeiListSection');

export function provideListSection(): { allHidden: ComputedRef<boolean> } {
  const rows = shallowReactive(new Map<ListKey, boolean>());
  provide(ListSectionKey, {
    report: (key, hidden) => {
      rows.set(key, hidden);
    },
    forget: (key) => {
      rows.delete(key);
    },
  });
  onScopeDispose(() => rows.clear());
  // Hidden once every row that reported is filtered out; a section with no rows is not hidden
  const allHidden = computed(() => rows.size > 0 && [...rows.values()].every(Boolean));
  return { allHidden };
}

/** The section around a list row, if any. */
export function useListSection(): ListSectionState | null {
  return inject(ListSectionKey, null);
}

/** Row side: keep the surrounding section informed about this row's visibility. */
export function reportToListSection(key: () => ListKey, hidden: () => boolean) {
  const section = useListSection();
  watchEffect(() => section?.report(key(), hidden()));
  onScopeDispose(() => {
    const current = key();
    if (current !== undefined) section?.forget(current);
  });
}
