import { provide, useId, type InjectionKey, type Ref, type WritableComputedRef } from 'vue';
import { useControllable } from '@/aria/controllable';
import { useListNavigation, type ListKey, type ListNavigation } from '@/aria/listbox/list-navigation';

export type SelectSize = 'sm' | 'md';
export type SelectVariant = 'compact' | 'comfortable';

/** Shared state of a MeiSelect and its MeiSelectItems. */
export interface SelectContextValue {
  list: ListNavigation;
  selectedKey: WritableComputedRef<ListKey | undefined>;
  select: (key: ListKey) => void;
  isOpen: WritableComputedRef<boolean>;
  size: Ref<SelectSize>;
  variant: Ref<SelectVariant>;
}

export const SelectContextKey: InjectionKey<SelectContextValue> = Symbol('MeiSelect');

/**
 * Prop defaults. Vue casts an absent Boolean to `false`, so `isOpen` /
 * `defaultOpen` default to `undefined` to keep the open state uncontrolled.
 */
export const SELECT_DEFAULTS = {
  isOpen: undefined,
  open: undefined,
  defaultOpen: undefined,
  size: 'md',
  variant: 'compact',
  isDisabled: false,
  isRequired: false,
} as const;

export function provideSelect(options: {
  isOpen: WritableComputedRef<boolean>;
  size: Ref<SelectSize>;
  variant: Ref<SelectVariant>;
  /** The selected key: `undefined` means nothing selected. */
  selectedKey: WritableComputedRef<ListKey | undefined>;
  onSelect: (key: ListKey) => void;
}): SelectContextValue {
  const list = useListNavigation({ idPrefix: useId() });
  const context: SelectContextValue = {
    list,
    selectedKey: options.selectedKey,
    select: options.onSelect,
    isOpen: options.isOpen,
    size: options.size,
    variant: options.variant,
  };
  provide(SelectContextKey, context);
  return context;
}

/** Read the selected key from either spelling: React Aria's `selectedKey` or `v-model`. */
export function useSelectedKey(props: { selectedKey?: ListKey; modelValue?: ListKey; defaultSelectedKey?: ListKey }, onChange?: (key: ListKey) => void) {
  return useControllable<ListKey | undefined>(
    () => props.selectedKey ?? props.modelValue,
    () => props.defaultSelectedKey,
    (key) => {
      if (key !== undefined) onChange?.(key);
    },
  );
}
