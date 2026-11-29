import { inject, provide, useId, type InjectionKey, type WritableComputedRef } from 'vue';

/** Shared state of a MeiTooltipTrigger and its MeiTooltip. */
export interface TooltipTriggerContextValue {
  isOpen: WritableComputedRef<boolean>;
  tooltipId: string;
  /** Closes immediately, ignoring the close delay. */
  closeNow: () => void;
}

export const TooltipTriggerContextKey: InjectionKey<TooltipTriggerContextValue> = Symbol('MeiTooltipTrigger');

export function provideTooltipTrigger(value: Omit<TooltipTriggerContextValue, 'tooltipId'>): TooltipTriggerContextValue {
  const context: TooltipTriggerContextValue = { ...value, tooltipId: useId() };
  provide(TooltipTriggerContextKey, context);
  return context;
}

export function useTooltipTrigger(): TooltipTriggerContextValue | null {
  return inject(TooltipTriggerContextKey, null);
}
