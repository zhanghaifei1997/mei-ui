import { inject, provide, type ComputedRef, type InjectionKey } from 'vue';
import type { ListKey } from '@/aria/listbox/list-navigation';

/** What a MeiSegmentedControl shares with its items. */
export interface SegmentedControlContextValue {
  /** The selected id, so each item can report `aria-checked`. */
  selected: ComputedRef<ListKey | undefined>;
}

export const SegmentedControlContextKey: InjectionKey<SegmentedControlContextValue> = Symbol('MeiSegmentedControl');

export function provideSegmentedControl(context: SegmentedControlContextValue) {
  provide(SegmentedControlContextKey, context);
}

export function useSegmentedControl(): SegmentedControlContextValue | null {
  return inject(SegmentedControlContextKey, null);
}
