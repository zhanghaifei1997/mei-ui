import { computed, nextTick, onMounted, onScopeDispose, onUnmounted, reactive, ref, watchEffect, type ComputedRef, type Ref } from 'vue';

/**
 * The keyboard side of React Aria's collections, for lists that are not menus:
 * listboxes (Select, Combobox) and the command palette's list. A menu with
 * submenus is left to Reka UI.
 *
 * Options register themselves as they mount; the engine keeps them in DOM
 * order, tracks which one is highlighted (the row the arrow keys are on, the
 * one `aria-activedescendant` points at), moves the highlight with the arrows,
 * Home/End and typeahead, and knows how to scroll it into view.
 *
 *   const list = useListNavigation({ idPrefix: listId });
 *   // in each option component:
 *   const option = list.useOption({ key, textValue, disabled, el });
 *   <div v-bind="option.attrs" @pointerenter="option.highlight" @click="option.activate">
 */
export type ListKey = string | number;

/** A "contains" match that ignores case and accents — React Aria's `useFilter().contains` with base sensitivity. */
export function contains(textValue: string, query: string): boolean {
  const fold = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  return fold(textValue).includes(fold(query));
}

export interface ListOption {
  key: ListKey;
  /** The text typeahead matches against, and what Select shows for the row. */
  textValue: string;
  disabled: boolean;
  /** Filtered out: skipped by the keyboard and invisible to the list. */
  hidden: boolean;
  el: HTMLElement | null;
}

export type ListDirection = 'next' | 'prev' | 'first' | 'last';

export interface ListNavigationOptions {
  /** Prefix for the id each option gets, so the list can point at it. */
  idPrefix: string;
  /** Wrap around at the ends with the arrow keys. Default true. */
  loop?: boolean;
  /** Highlight the first option as soon as one registers. Default true. */
  autoHighlight?: boolean;
}

export function useListNavigation(options: ListNavigationOptions) {
  const loop = options.loop ?? true;
  const autoHighlight = options.autoHighlight ?? true;

  const records = ref<ListOption[]>([]);
  const activeKey = ref<ListKey | null>(null);

  const ordered = computed<ListOption[]>(() => {
    const list = [...records.value];
    list.sort((a, b) => {
      if (!a.el || !b.el) return 0;
      // a before b when b follows a in the document
      return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });
    return list;
  });

  /** The options the keyboard can land on, in order. */
  const enabled = computed<ListOption[]>(() => ordered.value.filter((option) => !option.disabled && !option.hidden));

  const find = (key: ListKey | null) => (key === null ? undefined : records.value.find((option) => option.key === key));

  const optionId = (key: ListKey) => `${options.idPrefix}-${typeof key === 'number' ? `n${key}` : key}`;

  function register(option: ListOption) {
    if (!records.value.includes(option)) records.value = [...records.value, option];
    // Highlight lands on the first option to arrive unless something is already highlighted
    if (activeKey.value === null && autoHighlight && !option.disabled && !option.hidden) activeKey.value = option.key;
  }

  function unregister(option: ListOption) {
    records.value = records.value.filter((candidate) => candidate !== option);
    if (activeKey.value === option.key) activeKey.value = null;
  }

  /** Highlight an option, if the keyboard may land on it. */
  function setActive(key: ListKey | null) {
    const option = find(key);
    if (!option || option.disabled || option.hidden) return;
    activeKey.value = option.key;
  }

  function highlightIndex(index: number) {
    const list = enabled.value;
    if (list.length === 0) return;
    const position = loop ? (index + list.length) % list.length : Math.min(Math.max(index, 0), list.length - 1);
    const option = list[position];
    if (option) activeKey.value = option.key;
  }

  function navigate(direction: ListDirection) {
    const list = enabled.value;
    const current = list.findIndex((option) => option.key === activeKey.value);
    highlightIndex(direction === 'next' ? current + 1 : direction === 'prev' ? current - 1 : direction === 'first' ? 0 : list.length - 1);
  }

  // Typeahead: the typed characters pile up for a moment, and the first option
  // whose text starts with them is highlighted — after the current one, so the
  // same letter cycles through the options that share it.
  let typed = '';
  let typedAt = 0;
  let clearTimer: ReturnType<typeof setTimeout> | undefined;
  function typeahead(char: string) {
    const now = Date.now();
    typed = now - typedAt < 500 ? typed + char : char;
    typedAt = now;
    clearTimeout(clearTimer);
    clearTimer = setTimeout(() => {
      typed = '';
    }, 500);
    const needle = typed.toLowerCase();
    const list = enabled.value;
    const current = list.findIndex((option) => option.key === activeKey.value);
    const offset = needle.length === 1 && current >= 0 ? current + 1 : 0;
    for (let step = 0; step < list.length; step += 1) {
      const option = list[(offset + step) % list.length];
      if (option && option.textValue.toLowerCase().startsWith(needle)) {
        activeKey.value = option.key;
        return;
      }
    }
  }
  onUnmounted(() => clearTimeout(clearTimer));

  function scrollActiveIntoView(block: ScrollLogicalPosition = 'nearest') {
    const element = find(activeKey.value)?.el;
    if (element && typeof element.scrollIntoView === 'function') element.scrollIntoView({ block });
  }

  /** After the list re-renders, fall back to another option if the highlighted one went away. */
  async function settle() {
    await nextTick();
    if (find(activeKey.value) && !find(activeKey.value)?.hidden && !find(activeKey.value)?.disabled) return;
    activeKey.value = enabled.value[0]?.key ?? null;
  }

  const activeId: ComputedRef<string | undefined> = computed(() => (activeKey.value === null ? undefined : optionId(activeKey.value)));

  /** Hooks and attributes for one option row. Call from the option's setup. */
  function useOption(record: { key: ListKey; textValue: () => string; disabled?: () => boolean; hidden?: () => boolean; el: Ref<HTMLElement | null> }) {
    // A reactive record: the engine keeps its list in a deep ref, which hands
    // back proxies, so a plain object would never compare equal to its own
    // entry and `unregister` could not remove it (a row filtered out stayed
    // reachable by the arrows). `reactive()` returns the same proxy both
    // ways, and later changes to the row's text, state or element reach the
    // `ordered` / `enabled` views.
    // A row without an explicit textValue is matched by — and a Select shows —
    // its rendered text. Read in one place: a tree mounted under a Suspense
    // sets its template refs in a post-flush callback, i.e. *after* this
    // component's onMounted, and a second write that only looked at the prop
    // wiped the text the mount had just read.
    const textValue = () => record.textValue() || (record.el.value?.textContent ?? '').trim();
    const option: ListOption = reactive({
      key: record.key,
      textValue: textValue(),
      disabled: record.disabled?.() ?? false,
      hidden: record.hidden?.() ?? false,
      el: record.el.value,
    });
    // Keep the engine's copy in step with the row's props
    watchEffect(() => {
      option.textValue = textValue();
      option.disabled = record.disabled?.() ?? false;
      option.hidden = record.hidden?.() ?? false;
      option.el = record.el.value;
    });
    onMounted(() => {
      option.el = record.el.value;
      option.textValue = textValue();
      register(option);
    });
    onScopeDispose(() => unregister(option));

    const highlighted = computed(() => activeKey.value === record.key);
    const attrs = computed(() => ({
      id: optionId(record.key),
      role: 'option',
      'aria-disabled': option.disabled || undefined,
      'data-disabled': option.disabled || undefined,
      'data-highlighted': highlighted.value ? '' : undefined,
      // The list itself is the focus stop (aria-activedescendant); rows stay out of the tab order
      tabindex: -1,
    }));
    return {
      option,
      highlighted,
      attrs,
      id: optionId(record.key),
      highlight: () => setActive(record.key),
    };
  }

  return {
    activeKey,
    activeId,
    options: ordered,
    enabled,
    useOption,
    setActive,
    navigate,
    typeahead,
    scrollActiveIntoView,
    settle,
    optionId,
  };
}

export type ListNavigation = ReturnType<typeof useListNavigation>;
