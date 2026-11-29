import { CalendarDate, getLocalTimeZone, type DateValue } from '@internationalized/date';
import { formatDate } from '@/foundations/format';
import { cx } from '@/utils/cx';

/**
 * Shared building blocks for the date-picker family (port of BoardUI
 * `components/base/date-picker/shared.tsx`, MIT) — DateRangePicker (dual-month)
 * and DatePicker (single-month) are the same visual system (month panel, day
 * cell, editable date chip) around two different calendar roots.
 */

const CHIP_DATE = /^(\d{4})\/(\d{1,2})\/(\d{1,2})$/;

/** The date on a picker's trigger, `2026年11月29日` in the given locale. */
export function formatTriggerDate(date: CalendarDate, locale?: string): string {
  return formatDate(date.toDate(getLocalTimeZone()), { locale, style: 'date' });
}

/** The editable chip's text, in the Chinese order `YYYY/MM/DD`. */
export function formatChipDate(date: CalendarDate): string {
  return `${date.year}/${String(date.month).padStart(2, '0')}/${String(date.day).padStart(2, '0')}`;
}

/**
 * Parses the chip's own "YYYY/MM/DD" format back into a CalendarDate, or
 * `null` if the text isn't a valid date (out-of-range day/month is rejected
 * up front; CalendarDate itself constrains impossible day-in-month combos
 * like Feb 30).
 */
export function parseChipDate(text: string): CalendarDate | null {
  const match = text.trim().match(CHIP_DATE);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  try {
    return new CalendarDate(year, month, day);
  } catch {
    return null;
  }
}

/**
 * Two-letter weekdays ("Su", "Mo") only work in Latin scripts: cut down,
 * every Arabic name keeps just its article. Other scripts take the locale's
 * narrow names instead.
 */
export function usesLatinWeekdays(locale: string): boolean {
  return /^\p{Script=Latin}/u.test(new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2024, 0, 7)));
}

/** One month of Reka's calendar grid: its first day and its weeks. */
export interface CalendarMonth {
  value: DateValue;
  rows: DateValue[][];
}

/** Shared trigger-button chrome for both pickers (Figma's "Primary" button —
 *  calendar icon + formatted-value text, white surface, radius/2lg). */
export const triggerButtonClassName = cx(
  'inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded-2lg border border-border-button-default bg-background-primary-default p-2 shadow-xs outline-none',
  'transition-[background-color,border-color,box-shadow] duration-150 ease',
  'hover:bg-background-primary-hover hover:border-border-button-hover',
  'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus-ring',
  'disabled:cursor-not-allowed disabled:bg-background-primary-disabled disabled:text-text-tertiary disabled:shadow-none',
);

/** Shared popover chrome (Figma's rounded/3xl, background/secondary/default
 *  "Calendar component" surface) for both pickers. */
export const popoverClassName = cx(
  // Above the overlay layer, like the other floating surfaces.
  'z-(--z-index-floating) origin-top rounded-3xl bg-background-secondary-default shadow-dropdown',
  'transition duration-150 ease-out',
  'data-[entering]:opacity-0 data-[entering]:scale-95 data-[entering]:blur-[2px]',
  'data-[exiting]:opacity-0 data-[exiting]:scale-95 data-[exiting]:blur-[2px]',
);

/** The 16px month-nav chevron button. */
export const monthNavClassName =
  'flex size-4 cursor-pointer items-center justify-center rounded-[3px] text-text-secondary outline-none transition-colors duration-150 ease hover:bg-background-secondary-hover';

/** The day cell's interactive element (Reka's cell trigger). */
export const dayCellTriggerClassName = 'group/cell relative block size-8 p-0 outline-none';
