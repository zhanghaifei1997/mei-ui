import { inject, provide, shallowRef, useId, type InjectionKey, type ShallowRef, type WritableComputedRef } from 'vue';

/** Shared state of a MeiPopoverTrigger and its MeiPopover. */
export interface PopoverContextValue {
  isOpen: WritableComputedRef<boolean>;
  setOpen: (next: boolean) => void;
  close: () => void;
  /** The popover surface, once mounted (for outside-press dismissal). */
  panel: ShallowRef<HTMLElement | null>;
  popoverId: string;
  /** The id of the header title, when the popover has one: the dialog is named by it. */
  titleId: ShallowRef<string | undefined>;
}

export const PopoverContextKey: InjectionKey<PopoverContextValue> = Symbol('MeiPopover');

/** Where MeiPopoverHeader publishes its title's id. */
export const PopoverTitleKey: InjectionKey<ShallowRef<string | undefined>> = Symbol('MeiPopoverTitle');

export function providePopover(value: Omit<PopoverContextValue, 'popoverId' | 'titleId'>): PopoverContextValue {
  const context: PopoverContextValue = {
    ...value,
    popoverId: useId(),
    titleId: shallowRef<string | undefined>(undefined),
  };
  provide(PopoverContextKey, context);
  return context;
}

export function usePopover(): PopoverContextValue | null {
  return inject(PopoverContextKey, null);
}
