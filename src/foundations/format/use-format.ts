import { computed, inject, type ComputedRef } from 'vue';
import { IslandContextKey } from '@/aria/island';
import { DEFAULT_LOCALE, DirectionContextKey } from '@/foundations/direction/direction';
import {
  DEFAULT_CURRENCY,
  formatBytes,
  formatCurrency,
  formatDate,
  formatMonth,
  formatNumber,
  formatPercentage,
  formatRelativeTime,
  type CurrencyFormatOptions,
  type DateFormatOptions,
  type DateInput,
  type DateStyle,
  type NumberFormatOptions,
  type PercentFormatOptions,
} from './format';

export interface IslandFormat {
  /** The island's locale, `zh-CN` by default. */
  locale: ComputedRef<string>;
  /** The island's currency code, `CNY` by default. */
  currencyCode: ComputedRef<string>;
  /** `1,234,567` — options: `maximumFractionDigits`, `minimumFractionDigits`, `notation: 'compact'`. */
  number: (value: number, options?: NumberFormatOptions) => string;
  /** `¥1,234.50` in the island's currency. */
  currency: (value: number, options?: CurrencyFormatOptions) => string;
  /** `8.6%`. Pass `ratio: true` for `0.086`. */
  percent: (value: number, options?: PercentFormatOptions) => string;
  /** `2026年11月29日`; see `DateStyle` for the other shapes. */
  date: (value: DateInput, style?: DateStyle) => string;
  /** `11月` for the given 1-based month. */
  month: (month: number) => string;
  /** `刚刚` / `3分钟前` / `昨天`, then the date beyond a week. */
  relativeTime: (value: DateInput, now?: number) => string;
  /** `12 KB`. */
  bytes: (bytes: number) => string;
}

/**
 * The island's formatters. Every piece of copy with a number, an amount, a
 * date or a duration in it should come from here, so a host that sets
 * `<MeiUIRoot locale="…" :currency="…">` changes all of them at once.
 *
 *   const { currency, relativeTime } = useFormat();
 *   currency(1234.5);                    // ¥1,234.50
 *   relativeTime(message.at);            // 3分钟前
 */
export function useFormat(): IslandFormat {
  // Vue's inject must be called during setup; both reads below are
  const direction = inject(DirectionContextKey, null);
  const island = inject(IslandContextKey, null);
  const locale = computed(() => direction?.locale.value ?? DEFAULT_LOCALE);
  const currencyCode = computed(() => island?.currency.value ?? DEFAULT_CURRENCY);
  return {
    locale,
    currencyCode,
    number: (value, options) => formatNumber(value, { locale: locale.value, ...options }),
    currency: (value, options) => formatCurrency(value, { locale: locale.value, currency: currencyCode.value, ...options }),
    percent: (value, options) => formatPercentage(value, { locale: locale.value, ...options }),
    date: (value, style) => formatDate(value, { locale: locale.value, style }),
    month: (month) => formatMonth(month, locale.value),
    relativeTime: (value, now) => formatRelativeTime(value, { locale: locale.value, now }),
    bytes: (bytes) => formatBytes(bytes),
  };
}
