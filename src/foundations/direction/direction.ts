import { computed, inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue';

export type Direction = 'ltr' | 'rtl';

export interface DirectionContextValue {
  locale: Ref<string>;
  direction: ComputedRef<Direction>;
}

export const DirectionContextKey: InjectionKey<DirectionContextValue> = Symbol('MeiDirectionContext');

/** Languages written right to left (BCP 47 primary subtags). */
const RTL_LANGUAGES = new Set([
  'ar', 'arc', 'bal', 'ckb', 'dv', 'fa', 'glk', 'ha', 'he', 'khw', 'ks', 'ku', 'lrc', 'mfe', 'nqo', 'ps', 'rhg', 'sd',
  'sdh', 'skr', 'syr', 'ug', 'ur', 'yi',
]);

/** Arabic and Hebrew resolve to RTL; Chinese, English and most others to LTR. */
export function directionForLocale(locale: string): Direction {
  try {
    const language = new Intl.Locale(locale).language;
    return RTL_LANGUAGES.has(language) ? 'rtl' : 'ltr';
  } catch {
    return 'ltr';
  }
}

/** Read the direction set by the nearest MeiDirectionProvider; `ltr` without one. */
export function useDirection(): ComputedRef<Direction> {
  const context = inject(DirectionContextKey, null);
  if (context) return context.direction;
  // Vue's inject must be called during setup; returning a fresh computed keeps that contract
  return computed<Direction>(() => 'ltr');
}

/** The locale every `Intl` format falls back to: MeiUI's interface is Chinese. */
export const DEFAULT_LOCALE = 'zh-CN';

/** The BCP 47 locale set by the nearest MeiDirectionProvider; `zh-CN` without one. */
export function useLocale(): ComputedRef<string> {
  const context = inject(DirectionContextKey, null);
  if (context) return computed(() => context.locale.value);
  return computed(() => DEFAULT_LOCALE);
}

export function provideDirection(locale: Ref<string>): DirectionContextValue {
  const value: DirectionContextValue = { locale, direction: computed(() => directionForLocale(locale.value)) };
  provide(DirectionContextKey, value);
  return value;
}
