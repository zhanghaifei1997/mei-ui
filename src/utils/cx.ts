import { extendTailwindMerge } from 'tailwind-merge';
import { assertInsideIsland } from '@/aria/island';

/**
 * Ported from BoardUI `utils/cx.ts` (MIT).
 *
 * Merge Tailwind classes safely: last-write-wins on conflicting utilities,
 * e.g. `cx('h-9 rounded-2lg', 'h-12')` → `rounded-2lg h-12`.
 *
 * Every composite text utility from styles/typography.css is registered here
 * as a font-size class, so tailwind-merge does not mistake `text-body-medium`
 * for a text-color utility and drop it next to a real color such as
 * `text-text-primary`. If you add or rename a text style, mirror it here.
 */
const TEXT_FAMILIES = [
  'large-title',
  'display-1',
  'display-2',
  'display-3',
  'display-4',
  'title-1',
  'title-2',
  'title-3',
  'headline',
  'body',
  'body-2',
  'caption-1',
  'caption-2',
] as const;

const TEXT_WEIGHTS = ['regular', 'medium', 'semibold', 'bold'] as const;

const TEXT_STYLE_SUFFIXES = TEXT_FAMILIES.flatMap((family) =>
  TEXT_WEIGHTS.map((weight) => `${family}-${weight}`),
);

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: TEXT_STYLE_SUFFIXES }],
    },
  },
});

/**
 * Merge Tailwind classes safely. Last-write-wins on conflicting utilities.
 *
 * In development builds every component's root class passes through here, so
 * this is also where a component rendered outside a MeiUIRoot is reported: it
 * has none of the island's styles, and nothing else about that is an error.
 */
export const cx: typeof twMerge = import.meta.env.DEV
  ? (...inputs) => {
      assertInsideIsland();
      return twMerge(...inputs);
    }
  : twMerge;

/** Identity helper that gives the Tailwind IntelliSense extension a hook for
 *  sorting classes inside style objects. */
export function sortCx<
  T extends Record<string, string | number | Record<string, string | number | Record<string, string | number>>>,
>(classes: T): T {
  return classes;
}
