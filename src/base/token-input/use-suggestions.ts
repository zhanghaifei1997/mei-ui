import { computed, ref, shallowRef, watch, type ComputedRef } from 'vue';
import { contains } from '@/aria/listbox/list-navigation';
import type { Menu, TokenSuggestion, TokenTrigger } from './token-input-engine';

export interface Loaded {
  query: string;
  items: readonly TokenSuggestion[];
  loading: boolean;
  rule: number;
}

const fold = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** A "starts with" that ignores case and accents — the sibling of `contains`. */
function startsWith(textValue: string, query: string) {
  return fold(textValue).startsWith(fold(query));
}

/**
 * Ported from BoardUI `components/base/token-input/token-input.tsx` (`useSuggestions`, MIT;
 * behaviour from vercel-labs/ui, Apache-2.0).
 *
 * The items a trigger shows for its query: filtered data at once, or a loader's
 * results once typing pauses.
 */
export function useSuggestions(trigger: () => TokenTrigger | undefined, menu: () => Menu | null): ComputedRef<Loaded> {
  const query = computed(() => menu()?.match.query ?? '');
  const rule = computed(() => menu()?.rule ?? -1);
  const items = computed(() => trigger()?.items);
  const filter = computed(() => trigger()?.filter ?? 'contains');

  const filtered = computed(() => {
    const source = items.value;
    if (!source || typeof source === 'function') return null;
    const words = (item: TokenSuggestion) => [item.label, ...(item.keywords ?? [])];
    return source.filter((item) => {
      const how = filter.value;
      return typeof how === 'function'
        ? how(item, query.value)
        : words(item).some((word) => (how === 'startsWith' ? startsWith(word, query.value) : contains(word, query.value)));
    });
  });

  // The last results a loader gave. Within one trigger they stay up while
  // the next query loads; a new trigger starts empty.
  const loaded = shallowRef<{ query: string; items: readonly TokenSuggestion[]; rule: number }>({ query: '', items: [], rule: -1 });
  const open = computed(() => menu() !== null);
  watch(
    () => [open.value, items.value, query.value, rule.value] as const,
    ([isOpen, source, text, index], _previous, onCleanup) => {
      if (!isOpen || typeof source !== 'function') return;
      const controller = new AbortController();
      const timer = window.setTimeout(() => {
        source(text, controller.signal).then(
          (result) => !controller.signal.aborted && (loaded.value = { query: text, items: result, rule: index }),
          () => !controller.signal.aborted && (loaded.value = { query: text, items: [], rule: index }),
        );
      }, 150);
      onCleanup(() => {
        window.clearTimeout(timer);
        controller.abort();
      });
    },
    { immediate: true },
  );

  return computed<Loaded>(() => {
    if (filtered.value) return { query: query.value, items: filtered.value, loading: false, rule: rule.value };
    const same = loaded.value.rule === rule.value;
    return {
      query: query.value,
      items: same ? loaded.value.items : [],
      loading: open.value && (!same || loaded.value.query !== query.value),
      rule: rule.value,
    };
  });
}
