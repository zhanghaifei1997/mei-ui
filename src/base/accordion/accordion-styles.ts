import { sortCx } from '@/utils/cx';

/**
 * Ported from BoardUI `components/base/accordion/accordion.tsx` (MIT).
 *
 * Variants: `divided` (hairlines between rows), `contained` (the landing
 * FAQ's tray of cards), and `separated` (one bordered card per item).
 */

export type AccordionVariant = 'divided' | 'contained' | 'separated';

/** `chevron` flips to point up; `plus` turns into a close. */
export type AccordionIndicator = 'chevron' | 'plus';

const EASE = 'ease-[cubic-bezier(0.22,1,0.36,1)]';

export const accordionStyles = sortCx({
  group: {
    divided: 'flex flex-col divide-y divide-separator-border',
    // The landing FAQ: cards on a tray, inverted in dark mode so the cards
    // stay a step lighter than the page.
    contained: 'flex flex-col gap-[3px] rounded-[26px] bg-background-secondary-default p-[3px] dark:bg-background-primary-default',
    separated: 'flex flex-col gap-2',
  },
  item: {
    divided: '',
    contained: 'rounded-[23px] bg-background-primary-default dark:bg-background-secondary-default',
    // Modal's ground rather than the card surface: in dark mode the inputs
    // and switch tracks a settings group holds keep an edge against it.
    separated: 'rounded-2xl border border-border-button-default bg-background-full shadow-xs',
  },
  trigger: {
    divided: 'rounded-lg py-4',
    contained: 'rounded-[23px] px-5 py-4',
    separated: 'rounded-2xl px-4 py-3.5',
  },
  content: {
    divided: 'pb-4',
    contained: 'px-5 pb-5',
    separated: 'px-4 pb-4',
  },
});

export { EASE as ACCORDION_EASE };

/** Prop defaults of MeiAccordion. */
export const ACCORDION_DEFAULTS = {
  variant: 'divided',
  indicator: 'chevron',
  allowsMultipleExpanded: false,
  isDisabled: false,
} as const;

/**
 * Prop defaults of MeiAccordionItem. Vue casts an absent Boolean prop to
 * `false`; `isDisabled`, `isExpanded` and `defaultExpanded` default to
 * `undefined` instead, so "not set" really is "defer to the group".
 */
export const ACCORDION_ITEM_DEFAULTS = {
  headingLevel: 3,
  isDisabled: undefined,
  isExpanded: undefined,
  defaultExpanded: undefined,
} as const;
