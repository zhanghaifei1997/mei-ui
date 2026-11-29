import { inject, provide, type InjectionKey } from 'vue';
import type { ListNavigation } from '@/aria/listbox/list-navigation';

/** The list navigation behind a suggestion menu, shared by its rows. */
export const TokenSuggestionListKey: InjectionKey<ListNavigation> = Symbol('MeiTokenSuggestionList');

export function provideSuggestionList(list: ListNavigation) {
  provide(TokenSuggestionListKey, list);
}

export function useSuggestionList(): ListNavigation {
  const list = inject(TokenSuggestionListKey, null);
  if (!list) throw new Error('MeiTokenSuggestionRow must be inside a MeiTokenSuggestionMenu');
  return list;
}
