/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * Every number, amount, date and elapsed time MeiUI puts on screen goes
 * through here, so the interface reads as Chinese throughout: thousands
 * separators, `¥` amounts, `2026年11月29日`, `3分钟前`. The functions are
 * pure — they take the locale and currency explicitly. Components use
 * `useFormat()` (see `use-format.ts`), which reads both from the island.
 *
 *   const { currency, relativeTime } = useFormat();
 *   currency(1234.5);        // ¥1,234.50
 *   relativeTime(Date.now() - 180_000); // 3分钟前
 */

/** The locale MeiUI is written for. Used wherever an island (or a component outside one) does not set another. */
export const DEFAULT_LOCALE = 'zh-CN';
/** The currency amounts are shown in unless the island sets another. */
export const DEFAULT_CURRENCY = 'CNY';

export type LocaleLike = string | undefined;

export interface NumberFormatOptions {
  locale?: LocaleLike;
  /** Most fraction digits to show. Default 0 for whole numbers looks odd on money, so `currency` sets its own. */
  maximumFractionDigits?: number;
  minimumFractionDigits?: number;
  /** `compact` writes 1,234,567 as `123.5万`. */
  notation?: 'standard' | 'compact';
}

export interface CurrencyFormatOptions extends NumberFormatOptions {
  /** ISO 4217 code. Default `CNY`. */
  currency?: string;
}

export interface PercentFormatOptions {
  locale?: LocaleLike;
  maximumFractionDigits?: number;
  /** Pass `0.086` instead of `8.6`. */
  ratio?: boolean;
}

/** Anything `new Date()` accepts, plus the epoch milliseconds chat messages carry. */
export type DateInput = Date | number | string | null | undefined;

export type DateStyle =
  /** `2026年11月29日` */
  | 'date'
  /** `2026年11月29日 14:05` */
  | 'datetime'
  /** `14:05` */
  | 'time'
  /** `11月` */
  | 'month'
  /** `11月29日` */
  | 'month-day'
  /** `2026/11/29` — for dense chips and table cells */
  | 'short'
  /** `14:05` on another day, `2026/11/29 14:05` on this one */
  | 'auto';

export interface DateFormatOptions {
  locale?: LocaleLike;
  style?: DateStyle;
}

// 惰性创建：模块顶层不执行任何调用。顶层调用会被使用方的打包器当成副作用，整个模块就摇不掉了。
let formatters: Map<string, Intl.NumberFormat | Intl.DateTimeFormat | Intl.RelativeTimeFormat> | null = null;

function cached<T extends Intl.NumberFormat | Intl.DateTimeFormat | Intl.RelativeTimeFormat>(
  key: string,
  create: () => T,
): T {
  formatters ??= new Map();
  let formatter = formatters.get(key) as T | undefined;
  if (!formatter) {
    formatter = create();
    formatters.set(key, formatter);
  }
  return formatter;
}

const safeLocale = (locale: LocaleLike) => {
  const tag = locale || DEFAULT_LOCALE;
  try {
    new Intl.NumberFormat(tag);
    return tag;
  } catch {
    return DEFAULT_LOCALE;
  }
};

/**
 * Fraction digits for `Intl.NumberFormat`, which throws unless both are
 * within 0–20 and the minimum does not exceed the maximum — so
 * `{ maximumFractionDigits: 0 }` on its own must not keep a minimum of 2.
 */
function fractionDigits(options: { maximumFractionDigits?: number; minimumFractionDigits?: number }, defaultMaximum: number, defaultMinimum: number) {
  const clamp = (value: number) => Math.min(20, Math.max(0, Math.trunc(value)));
  const maximumFractionDigits = clamp(options.maximumFractionDigits ?? defaultMaximum);
  return { maximumFractionDigits, minimumFractionDigits: Math.min(maximumFractionDigits, clamp(options.minimumFractionDigits ?? defaultMinimum)) };
}

/** `1,234,567.9` — or `123.5万` when `notation: 'compact'`. Non-finite input renders as `—`. */
/*#__NO_SIDE_EFFECTS__*/
export function formatNumber(value: number, options: NumberFormatOptions = {}): string {
  if (!Number.isFinite(value)) return '—';
  const locale = safeLocale(options.locale);
  const notation = options.notation ?? 'standard';
  const { maximumFractionDigits, minimumFractionDigits } = fractionDigits(options, 0, 0);
  return cached(`n:${locale}:${notation}:${maximumFractionDigits}:${minimumFractionDigits}`, () => new Intl.NumberFormat(locale, { notation, maximumFractionDigits, minimumFractionDigits })).format(value);
}

/** `¥1,234.50` in the given (default `CNY`) currency, two decimals unless told otherwise. */
/*#__NO_SIDE_EFFECTS__*/
export function formatCurrency(value: number, options: CurrencyFormatOptions = {}): string {
  if (!Number.isFinite(value)) return '—';
  const locale = safeLocale(options.locale);
  const currency = options.currency ?? DEFAULT_CURRENCY;
  const { maximumFractionDigits, minimumFractionDigits } = fractionDigits(options, 2, 2);
  const notation = options.notation ?? 'standard';
  return cached(
    `c:${locale}:${currency}:${notation}:${maximumFractionDigits}:${minimumFractionDigits}`,
    () => new Intl.NumberFormat(locale, { style: 'currency', currency, currencyDisplay: 'narrowSymbol', notation, maximumFractionDigits, minimumFractionDigits }),
  ).format(value);
}

/** `8.6%`. Pass `ratio: true` for `0.086`. */
/*#__NO_SIDE_EFFECTS__*/
export function formatPercentage(value: number, options: PercentFormatOptions = {}): string {
  if (!Number.isFinite(value)) return '—';
  const locale = safeLocale(options.locale);
  const { maximumFractionDigits } = fractionDigits(options, 1, 0);
  return cached(`p:${locale}:${maximumFractionDigits}`, () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits })).format(options.ratio ? value : value / 100);
}

function toDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * A date in Chinese. `auto` drops the day on anything from today, which is
 * what a chat transcript or an activity feed wants.
 */
/*#__NO_SIDE_EFFECTS__*/
export function formatDate(value: DateInput, options: DateFormatOptions = {}): string {
  const date = toDate(value);
  if (!date) return '';
  const locale = safeLocale(options.locale);
  const style = options.style ?? 'date';
  const resolved: DateStyle = style === 'auto' ? (sameDay(date, new Date()) ? 'time' : 'datetime') : style;
  const presets: Record<DateStyle, Intl.DateTimeFormatOptions> = {
    date: { year: 'numeric', month: 'long', day: 'numeric' },
    datetime: { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' },
    time: { hour: '2-digit', minute: '2-digit' },
    month: { month: 'long' },
    'month-day': { month: 'long', day: 'numeric' },
    short: { year: 'numeric', month: '2-digit', day: '2-digit' },
    auto: {},
  };
  return cached(`d:${locale}:${resolved}`, () => new Intl.DateTimeFormat(locale, presets[resolved])).format(date);
}

/** The month a chart axis or a calendar header names: `1月` … `12月` (1-based). */
/*#__NO_SIDE_EFFECTS__*/
export function formatMonth(month: number, locale?: LocaleLike): string {
  if (!Number.isInteger(month) || month < 1 || month > 12) return '';
  const tag = safeLocale(locale);
  return cached(`m:${tag}`, () => new Intl.DateTimeFormat(tag, { month: 'short' })).format(new Date(2024, month - 1, 1));
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * How long ago something happened, the way Chinese readers expect it:
 * `刚刚`, then `45秒钟前` / `3分钟前` / `5小时前` through `Intl.RelativeTimeFormat`
 * (which writes `昨天` and `前天` on its own), and the full date once it is
 * more than a week back.
 */
/*#__NO_SIDE_EFFECTS__*/
export function formatRelativeTime(value: DateInput, options: { locale?: LocaleLike; now?: number } = {}): string {
  const date = toDate(value);
  if (!date) return '';
  const now = options.now ?? Date.now();
  const elapsed = Math.max(0, now - date.getTime());
  if (elapsed < 45_000) return '刚刚';
  const locale = safeLocale(options.locale);
  const relative = cached(`r:${locale}`, () => new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }));
  if (elapsed < HOUR) return relative.format(-Math.round(elapsed / MINUTE), 'minute');
  if (elapsed < DAY) return relative.format(-Math.round(elapsed / HOUR), 'hour');
  if (elapsed < 7 * DAY) return relative.format(-Math.round(elapsed / DAY), 'day');
  return formatDate(date, { locale, style: sameDay(date, new Date(now)) ? 'datetime' : 'date' });
}

/** A short countdown or elapsed time, `mm:ss` under an hour and `h:mm:ss` above it. */
/*#__NO_SIDE_EFFECTS__*/
export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** File sizes and storage: `712 B`, `12 KB`, `1.2 MB`. Units stay Latin — that is the convention in Chinese interfaces too. */
/*#__NO_SIDE_EFFECTS__*/
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
