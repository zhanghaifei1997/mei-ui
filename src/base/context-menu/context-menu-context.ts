import { inject, provide, type InjectionKey } from 'vue';
import type { ListKey } from '@/aria/listbox/list-navigation';

/**
 * The root menu's action handler and close, for the menus in its submenus:
 * an item in a submenu reports its id to the root's `onAction`.
 */
export interface ContextMenuRootAction {
  onAction: (key: ListKey) => void;
  close: () => void;
}

export const ContextMenuRootActionKey: InjectionKey<ContextMenuRootAction> = Symbol('MeiContextMenuRootAction');

export function provideContextMenuRootAction(value: ContextMenuRootAction) {
  provide(ContextMenuRootActionKey, value);
}

export function useContextMenuRootAction(): ContextMenuRootAction | null {
  return inject(ContextMenuRootActionKey, null);
}
