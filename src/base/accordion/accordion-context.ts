import { inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import type { AccordionIndicator, AccordionVariant } from './accordion-styles';

/** React Aria's `Key`: the id of an accordion item, as `expandedKeys` refers to it. */
export type AccordionKey = string | number;

/** What a MeiAccordion hands its items: the look, and the expansion state they share. */
export interface AccordionGroupState {
  variant: Ref<AccordionVariant>;
  indicator: Ref<AccordionIndicator>;
  isDisabled: ComputedRef<boolean>;
  isExpanded: (key: AccordionKey) => boolean;
  /** Expands the item, or collapses it; other items close unless several may stay open. */
  toggle: (key: AccordionKey) => void;
}

export const AccordionGroupKey: InjectionKey<AccordionGroupState> = Symbol('MeiAccordionGroup');

export function provideAccordionGroup(state: AccordionGroupState) {
  provide(AccordionGroupKey, state);
  return state;
}

/** The surrounding MeiAccordion, or `null` for a standalone MeiAccordionItem. */
export function useAccordionGroup(): AccordionGroupState | null {
  return inject(AccordionGroupKey, null);
}
