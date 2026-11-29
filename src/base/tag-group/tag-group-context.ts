import { computed, inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import type { ListKey } from '@/aria/listbox/list-navigation';

export type TagSize = 'medium' | 'small';
export type TagSelectionMode = 'none' | 'single' | 'multiple';

/** What a MeiTagGroup shares with its tags. */
export interface TagGroupContextValue {
  size: ComputedRef<TagSize>;
  selectionMode: ComputedRef<TagSelectionMode>;
  selected: ComputedRef<Set<ListKey>>;
  /** The group was given an `onRemove` handler, so tags can be removed. */
  allowsRemoving: ComputedRef<boolean>;
  toggle: (key: ListKey) => void;
  remove: (key: ListKey) => void;
  /** The tag that is in the tab order; every other tag has `tabindex="-1"`. */
  focusedKey: Ref<ListKey | null>;
  setFocusedKey: (key: ListKey) => void;
  /** Move focus `delta` tags along, wrapping around at either end. */
  moveFocus: (from: ListKey, delta: number) => void;
  registerTag: (key: ListKey, element: HTMLElement) => void;
  unregisterTag: (key: ListKey, element: HTMLElement) => void;
}

export const TagGroupContextKey: InjectionKey<TagGroupContextValue> = Symbol('MeiTagGroup');

export function provideTagGroup(context: TagGroupContextValue) {
  provide(TagGroupContextKey, context);
}

/** The surrounding tag group, or `null` outside one. */
export function useTagGroup(): TagGroupContextValue | null {
  return inject(TagGroupContextKey, null);
}

/** Element order within the document, for tag-to-tag keyboard navigation. */
export function byDocumentOrder(a: { element: HTMLElement }, b: { element: HTMLElement }) {
  return a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}
