import { provide, useId, type ComputedRef, type InjectionKey, type Ref, type WritableComputedRef } from 'vue';
import { useListNavigation, contains as listContains, type ListKey, type ListNavigation } from '@/aria/listbox/list-navigation';
import type { InputSize } from '@/base/input/input-styles';

export type ComboBoxSelectionMode = 'single' | 'multiple';

/** Shared state of a MeiCombobox and its items and tags. */
export interface ComboBoxContextValue {
  list: ListNavigation;
  selectionMode: Ref<ComboBoxSelectionMode>;
  /** The picked keys, in the order they were picked (at most one in single mode). */
  selectedKeys: WritableComputedRef<ListKey[]>;
  /** What is typed in the field: the query. */
  inputValue: WritableComputedRef<string>;
  isOpen: WritableComputedRef<boolean>;
  open: () => void;
  close: () => void;
  /** Pick a row; in multiple mode picking a picked row unpicks it. */
  toggle: (key: ListKey) => void;
  removeTag: (key: ListKey) => void;
  size: Ref<InputSize>;
  /** Disabled or read-only: the list cannot open and tags cannot be removed. */
  isLocked: ComputedRef<boolean>;
  /** Match a row's text against the query; decides which rows are shown. */
  matches: (textValue: string) => boolean;
  listId: string;
}

export const ComboBoxContextKey: InjectionKey<ComboBoxContextValue> = Symbol('MeiComboBox');

/**
 * Prop defaults. Vue casts an absent Boolean to `false`, so the controlled
 * `isOpen` / `defaultOpen` default to `undefined` to stay uncontrolled.
 */
export const COMBOBOX_DEFAULTS = {
  isOpen: undefined,
  open: undefined,
  defaultOpen: undefined,
  inputValue: undefined,
  selectionMode: 'single',
  size: 'medium',
  emptyMessage: '没有匹配的结果',
  isDisabled: false,
  isReadOnly: false,
  isRequired: false,
  menuTrigger: 'input',
} as const;

/** React Aria's `useFilter().contains` with base sensitivity: ignores case and accents. */
export const contains = listContains;

/** `value` is a key in single mode and an array of keys in multiple mode. */
export function normalizeKeys(value: ListKey | ListKey[] | undefined): ListKey[] | undefined {
  if (value === undefined) return undefined;
  return Array.isArray(value) ? value : [value];
}

export function provideComboBox(options: {
  selectionMode: Ref<ComboBoxSelectionMode>;
  size: Ref<InputSize>;
  isLocked: ComputedRef<boolean>;
  selectedKeys: WritableComputedRef<ListKey[]>;
  inputValue: WritableComputedRef<string>;
  isOpen: WritableComputedRef<boolean>;
  open: () => void;
  close: () => void;
  toggle: (key: ListKey) => void;
  removeTag: (key: ListKey) => void;
  matches: (textValue: string) => boolean;
}): ComboBoxContextValue {
  const list = useListNavigation({ idPrefix: useId(), autoHighlight: false });
  const context: ComboBoxContextValue = {
    list,
    listId: useId(),
    ...options,
  };
  provide(ComboBoxContextKey, context);
  return context;
}
