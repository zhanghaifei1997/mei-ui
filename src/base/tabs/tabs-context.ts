import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';
import type { ListKey } from '@/aria/listbox/list-navigation';

/** What a MeiTabs shares with its tabs: which one is selected. */
export interface TabsContextValue {
  selected: ComputedRef<ListKey | undefined>;
}

export const TabsContextKey: InjectionKey<TabsContextValue> = Symbol('MeiTabs');

export function provideTabs(context: TabsContextValue) {
  provide(TabsContextKey, context);
}

/** The surrounding tabs, or `null` outside one. */
export function useTabs(): TabsContextValue | null {
  return inject(TabsContextKey, null);
}
