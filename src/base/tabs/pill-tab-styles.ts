import { sortCx } from '@/utils/cx';

/**
 * Ported from BoardUI `components/base/tabs/pill-tab.tsx` (MIT).
 *
 * Figma source: Board UI → "ai_chat" → Changes / Browser panel switcher
 * (node 4030:5993 region) — the fully-rounded pill tab, in two styles.
 */
export type PillTabVariant = 'blue' | 'gray';

export const pillTabStyles = sortCx({
  radius: {
    blue: 'rounded-full',
    gray: 'rounded-2lg',
  },
  thumb: {
    blue: 'bg-pill-tab-blue-selected-background',
    gray: 'bg-background-tertiary-default',
  },
  hover: {
    blue: 'bg-pill-tab-blue-hover-background',
    gray: 'bg-background-primary-hover',
  },
  selectedIcon: {
    blue: 'text-accent-500',
    gray: 'text-foreground-icon-primary',
  },
  selectedLabel: {
    blue: 'text-accent-500',
    gray: 'text-text-primary',
  },
});
