import { inject, provide, useId, type InjectionKey, type Ref, type ShallowRef, type WritableComputedRef } from 'vue';

/** The panel's density, read by the rows, groups and dividers inside it. */
export type DropdownVariant = 'comfortable' | 'compact';

export interface DropdownContextValue {
  isOpen: WritableComputedRef<boolean>;
  setOpen: (next: boolean) => void;
  close: () => void;
  trigger: ShallowRef<HTMLElement | null>;
  panel: ShallowRef<HTMLElement | null>;
  triggerId: string;
  popoverId: string;
}

export const DropdownContextKey: InjectionKey<DropdownContextValue> = Symbol('MeiDropdown');
export const DropdownVariantKey: InjectionKey<Ref<DropdownVariant>> = Symbol('MeiDropdownVariant');

export function provideDropdown(value: Omit<DropdownContextValue, 'triggerId' | 'popoverId'>): DropdownContextValue {
  const context: DropdownContextValue = { ...value, triggerId: useId(), popoverId: useId() };
  provide(DropdownContextKey, context);
  return context;
}

/** The surrounding dropdown; `null` outside one. */
export function useDropdown(): DropdownContextValue | null {
  return inject(DropdownContextKey, null);
}

export function provideDropdownVariant(variant: Ref<DropdownVariant>) {
  provide(DropdownVariantKey, variant);
}

export function useDropdownVariant(): DropdownVariant {
  return inject(DropdownVariantKey, null)?.value ?? 'comfortable';
}
