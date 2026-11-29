/**
 * The editor's state and behaviour, outside the framework: the DOM is the
 * editor's, and edits arrive from native events faster than renders. Vue hears
 * about what it shows: the hosts, emptiness, the open match and the status.
 *
 * Adapted from vercel-labs/ui, packages/core/src/components/
 * token-input/token-input-api.ts and trigger-menu-levels.ts at commit
 * 724a7d6c2d0c, through BoardUI's `createTokenEngine`
 * (`components/base/token-input/token-input.tsx`). Changes: BoardUI
 * formatting; ported to MeiUI for Vue, with the props read through a getter
 * instead of a ref.
 * Copyright 2026 Vercel, Inc. Licensed under the Apache License, Version 2.0
 * (https://www.apache.org/licenses/LICENSE-2.0); modified by BoardUI and
 * MeiUI as noted.
 */
import type { VNodeChild } from 'vue';
import type { IconComponent } from '@/icons/create-icon';
import type { EditDetails, TokenInputChangeReason } from './token-input-editing';
import {
  isToken,
  normalizeValue,
  offsetText,
  removedTokens,
  replaceRange,
  sameValue,
  textDiff,
  valueLength,
  type TextRange,
  type Token,
  type TokenCodec,
  type TokenInputValue,
} from './token-input-model';
import type { TokenView } from './token-input-view';
import { findTriggerMatch, lookBehind, mapDismissed, type DismissedMatch, type TriggerMatch, type TriggerRule } from './trigger-match';
import { createUndoStack, type UndoStackOptions } from './undo-stack';

export interface TokenSuggestion {
  /** Becomes the token's `value`. */
  id: string;
  /** What the row and the token show. Matched against the query. */
  label: string;
  /** Muted text at the end of the row, like a folder or a shortcut. */
  description?: string;
  /** Icon shown in the row and on the token. */
  icon?: IconComponent;
  /** More words the query matches. */
  keywords?: string[];
  isDisabled?: boolean;
}

/** One suggestion menu: which trigger opened it, and the match it is open on. */
export type Menu = { rule: number; match: TriggerMatch };

/**
 * A trigger: the text that opens its menu, and what the menu offers.
 * (BoardUI's `TokenTrigger`; React Aria-style render functions become Vue
 * ones — `renderItem` returns vnodes, `renderToken` on the field does too.)
 */
export interface TokenTrigger<T extends TokenSuggestion = TokenSuggestion> extends TriggerRule {
  /** The kind of token an insertion creates, like `"file"` or `"command"`. */
  type: string;
  /** The suggestions, or a loader called with the query and an AbortSignal once typing pauses. */
  items: readonly T[] | ((query: string, signal: AbortSignal) => Promise<readonly T[]>);
  /** How typing narrows `items` given as data. Default "contains", ignoring case and accents. Loaded items are not filtered. */
  filter?: 'contains' | 'startsWith' | ((item: T, query: string) => boolean);
  /** The menu's heading and accessible name, like "文件". */
  title?: string;
  /** How its tokens look: a grey chip, or one in the accent colour. Default "neutral". */
  tone?: 'neutral' | 'accent';
  /** Shown when nothing matches; without it the menu closes instead. */
  emptyState?: string;
  /** The token an item inserts. Default: this trigger's type, the item's id and label, its icon and the tone. */
  toToken?: (item: T) => Omit<Token, 'id'>;
  /** Custom row content. Default: icon, label and description. */
  renderItem?: (item: T) => VNodeChild;
}

/** What the engine needs from the component; read on every use, so a prop change applies at once. */
export type EngineProps = {
  onValueChange?: (value: TokenInputValue, details: { reason: TokenInputChangeReason; removed: Token[]; event?: Event }) => void;
  onSubmit?: (value: TokenInputValue) => void;
  submitShortcut: 'enter' | 'mod+enter';
  multiline: boolean;
  tokenDeletion: 'whole' | 'select' | 'revert';
  copy: 'codec' | 'label';
  codec: TokenCodec;
  triggers?: readonly TokenTrigger[];
  getTokenDescription?: (token: Token) => string;
  historyOptions?: UndoStackOptions;
  isDisabled: boolean;
  isReadOnly: boolean;
};

// Reasons a person caused, which a trigger menu follows.
const userReasons = new Set<string>(['input-change', 'paste', 'drop', 'cut']);

// A controlled value passed back as the same array keeps its normalized form,
// so tokens keep their ids and hosts.
const normalized = new WeakMap<TokenInputValue, TokenInputValue>();
export function normalizedOnce(value: TokenInputValue) {
  let result = normalized.get(value);
  if (!result) normalized.set(value, (result = normalizeValue(value)));
  return result;
}

const caretAt = (offset: number): TextRange => ({ start: offset, end: offset });

/** Token kinds read out in Chinese when the trigger has no `title`; other kinds are read as their type. */
const TOKEN_TYPE_LABELS: Record<string, string> = {
  file: '文件',
  folder: '文件夹',
  command: '命令',
  user: '成员',
  member: '成员',
  page: '页面',
  doc: '文档',
  document: '文档',
  repo: '仓库',
  branch: '分支',
  issue: '问题',
  image: '图片',
};

// The grey chip wears the menu's highlighted-row fill: neutral-100 on light
// cards, and a step lighter than the card in dark, never darker.
export const TOKEN_TONE = {
  neutral: 'bg-dropdown-item-hover-background text-text-primary',
  accent: 'bg-button-ghost-background text-button-ghost-foreground',
} as const;

export const TOKEN_BASE =
  'mx-px inline-flex max-w-full items-center gap-1 rounded-md px-1 align-bottom text-body-medium whitespace-nowrap select-none transition-shadow duration-150 data-[selected]:ring-2 data-[selected]:ring-border-focus-ring';

export function tokenHostClassName(token: Token) {
  const tone = (token.data?.tone as 'neutral' | 'accent' | undefined) ?? 'neutral';
  return `${TOKEN_BASE} ${TOKEN_TONE[tone]}`;
}

export function createTokenEngine({
  initial,
  props,
  view,
  element,
  setEmpty,
  setMenu,
  setStatus,
}: {
  initial: TokenInputValue;
  /** The latest props, read on every use. */
  props: () => EngineProps;
  /** The view and the editable element, once they exist. */
  view: () => TokenView | null;
  element: () => HTMLElement | null;
  setEmpty: (empty: boolean) => void;
  setMenu: (menu: Menu | null) => void;
  setStatus: (update: (previous: string) => string) => void;
}) {
  let committed = initial;
  let selection: TextRange | null = null;
  let focused = false;
  let composing = false;
  let current: Menu | null = null;
  let dismissed: DismissedMatch[] = [];
  let messages: string[] = [];
  const history = createUndoStack<{ value: TokenInputValue; selection: TextRange | null }>({ value: committed, selection: null }, () => props().historyOptions);

  const rules = (): readonly TokenTrigger[] => props().triggers ?? [];
  // Read after a token's label ("需求简报.md 文件"): the trigger's title, a Chinese name for a
  // common kind, or the type as written
  const describe = (token: Token) =>
    props().getTokenDescription?.(token) ?? rules().find((trigger) => trigger.type === token.type)?.title ?? TOKEN_TYPE_LABELS[token.type] ?? token.type;
  const editable = () => !props().isDisabled && !props().isReadOnly;

  // Says what happened to tokens, joined, so several changes at once are one message.
  function say(message: string) {
    messages.push(message);
    setStatus((previous) => {
      const next = messages.join('。');
      return next === previous ? `${next} ` : next;
    });
    queueMicrotask(() => (messages = []));
  }

  function render(after?: TextRange) {
    const tokenView = view();
    if (!tokenView) return;
    tokenView.render(committed);
    const length = valueLength(committed);
    const target = after ?? (focused ? selection : null);
    if (target && focused) {
      tokenView.select({ start: Math.min(target.start, length), end: Math.min(target.end, length) });
      if (!props().multiline) revealCaret(Math.min(target.end, length));
    }
    markSelected();
  }

  // A one-line field scrolls sideways: after a programmatic caret move, like
  // a chip landing at the end, the caret is brought back into view.
  function revealCaret(offset: number) {
    const box = element();
    const rect = view()?.rectAt(offset);
    if (!box || !rect) return;
    const bounds = box.getBoundingClientRect();
    const margin = 8;
    if (rect.x > bounds.right - margin) box.scrollLeft += rect.x - bounds.right + margin;
    else if (rect.x < bounds.left + margin) box.scrollLeft -= bounds.left + margin - rect.x;
  }

  // Tokens inside the selection, or the one Backspace selected, carry data-selected.
  function markSelected() {
    const box = element();
    if (!box) return;
    const range = selection && selection.start !== selection.end ? selection : null;
    let at = 0;
    const inside = new Set<string>();
    for (const segment of committed) {
      if (isToken(segment) && range && at >= range.start && at < range.end) inside.add(segment.id!);
      at += isToken(segment) ? 1 : segment.length;
    }
    box.querySelectorAll<HTMLElement>('[data-token-id]').forEach((host) => {
      host.toggleAttribute('data-selected', inside.has(host.getAttribute('data-token-id')!));
    });
  }

  function commit(
    next: TokenInputValue,
    { reason, event, selection: after, group, record = true }: EditDetails & { record?: boolean },
  ): boolean {
    const before = committed;
    // A one-line field holds no line breaks: pasted or dropped ones become spaces.
    const value = normalizeValue(
      props().multiline ? next : next.map((segment) => (typeof segment === 'string' ? segment.replace(/\r?\n/g, ' ') : segment)),
    );
    normalized.set(value, value);
    if (sameValue(before, value)) {
      if (after) setSelection(after);
      return false;
    }
    const removed = removedTokens(before, value);
    committed = value;
    if (after) selection = after;
    render(after);
    if (record) history.record({ value, selection: after ?? null }, { group });
    setEmpty(valueLength(value) === 0);
    props().onValueChange?.(value, { reason, removed, event });
    const diff = textDiff(offsetText(before), offsetText(value));
    onInput(diff.range, diff.inserted.length, userReasons.has(reason));
    for (const token of removed) say(`已移除 ${describe(token)} ${token.label}`);
    return true;
  }

  function setSelection(next: TextRange | null) {
    selection = next;
    if (next && view() && focused) view()!.select(next);
    markSelected();
    onSelection();
  }

  // Inserts at a range: text, a token followed by a space unless one follows, or a value.
  function insertAt(range: TextRange, content: string | Omit<Token, 'id'> | TokenInputValue, reason: TokenInputChangeReason) {
    const inserted: TokenInputValue = Array.isArray(content)
      ? normalizeValue(content)
      : typeof content === 'string'
        ? [content]
        : normalizeValue([content as Token]);
    const token = inserted.length === 1 && isToken(inserted[0]) ? inserted[0] : undefined;
    const following = offsetText(committed)[range.end];
    if (token && (following === undefined || !/\s/.test(following))) inserted.push(' ');
    const end = range.start + valueLength(inserted);
    if (!commit(replaceRange(committed, range, inserted), { reason, selection: caretAt(end) })) return false;
    if (token) say(`已插入 ${describe(token)} ${token.label}`);
    return true;
  }

  function undo(event?: Event) {
    const entry = history.undo();
    return !!entry && commit(entry.value, { reason: 'undo', event, selection: entry.selection ?? undefined, record: false });
  }

  function redo(event?: Event) {
    const entry = history.redo();
    return !!entry && commit(entry.value, { reason: 'redo', event, selection: entry.selection ?? undefined, record: false });
  }

  /* ---------------------------------------------- the match and its menu */

  // The caret, or null while unfocused or with a selection.
  const caret = () => (focused && selection && selection.start === selection.end ? selection.end : null);

  function matchAtCaret() {
    const at = caret();
    if (at === null) return null;
    const offset = Math.max(0, at - lookBehind(rules()));
    return findTriggerMatch(offsetText(committed).slice(offset, at), offset, rules());
  }

  function enter(found: { rule: number; match: TriggerMatch }) {
    current = found;
    setMenu(found);
  }

  // Ends the match. Escape also remembers it as dismissed, so it stays
  // closed until its trigger is deleted or retyped.
  function end({ dismiss = false } = {}) {
    if (!current) return;
    if (dismiss) {
      const at = caret() ?? current.match.end;
      dismissed.push({ trigger: current.match.trigger, start: current.match.start, end: Math.max(at, current.match.end) });
    }
    current = null;
    setMenu(null);
  }

  // Opens the match at the caret, even a dismissed one, for Ctrl+Space.
  function reopen() {
    const found = matchAtCaret();
    if (!found) return false;
    dismissed = dismissed.filter((entry) => entry.start !== found.match.start);
    enter(found);
    return true;
  }

  // An edit moves dismissed matches, then finds the match at the caret. A
  // match opens only when a person's edit touched it: never on focus, a
  // caret move or a program's edit.
  function onInput(range: TextRange, inserted: number, user: boolean) {
    dismissed = dismissed.flatMap((entry) => mapDismissed(entry, range, inserted) ?? []);
    if (composing) return;
    const found = matchAtCaret();
    const isDismissed = !!found && dismissed.some((entry) => entry.start === found.match.start && entry.trigger === found.match.trigger);
    const editEnd = range.start + inserted;
    const touched = !!found && range.start <= found.match.end && editEnd >= found.match.start;
    const same = !!found && current?.match.start === found.match.start && current.match.trigger === found.match.trigger;
    if (!found || isDismissed || (!same && !(user && touched))) return end();
    enter(found);
  }

  // The caret left the match: it closes. A caret still in the same match stays.
  function onSelection() {
    if (!current) return;
    const at = caret();
    if (at === null || at < current.match.start + current.match.trigger.length) return end();
    if (matchAtCaret()?.match.start !== current.match.start) end();
  }

  function choose(item: TokenSuggestion) {
    if (!current || item.isDisabled) return;
    const trigger = props().triggers?.[current.rule];
    const at = caret();
    if (!trigger || at === null) return;
    const token = trigger.toToken?.(item) ?? {
      type: trigger.type,
      value: item.id,
      label: item.label,
      data: { icon: item.icon, tone: trigger.tone ?? 'neutral', trigger: trigger.char },
    };
    const range = { start: current.match.start, end: at };
    end();
    insertAt(range, token, 'item-press');
  }

  return {
    latest: () => committed,
    editable,
    codec: () => props().codec,
    tokenDeletion: () => props().tokenDeletion,
    copy: () => props().copy,
    submitShortcut: () => props().submitShortcut,
    multiline: () => props().multiline,
    describe,
    commit,
    seal: history.seal,
    undo,
    redo,
    canSubmit: () => !!props().onSubmit,
    submit: (event: Event) => props().onSubmit?.(committed),
    say,
    composing: () => composing,
    setComposing(next: boolean) {
      composing = next;
    },
    setSelection,
    setFocused(next: boolean) {
      focused = next;
      if (!next) onSelection();
    },
    // Menu and component plumbing.
    render,
    insertAt,
    choose,
    end,
    reopen,
    current: () => current,
    selection: () => (focused ? selection : null),
    // Chips get their label a render later, which widens them; a one-line
    // field checks the caret is still in view once they have.
    revealSelection() {
      if (!props().multiline && focused && selection) revealCaret(selection.end);
    },
    // A value from outside, like a controlled reset after sending, is its own undo step.
    setFromOutside(value: TokenInputValue) {
      if (value === committed) return;
      if (!sameValue(value, committed)) history.record({ value, selection: null });
      committed = value;
      render();
      setEmpty(valueLength(value) === 0);
    },
    focus(at: 'start' | 'end' = 'end') {
      const box = element();
      if (!box) return;
      box.focus({ preventScroll: true });
      focused = true;
      setSelection(caretAt(at === 'start' ? 0 : valueLength(committed)));
    },
    undoRedo: { undo: () => undo(), redo: () => redo() },
  };
}

export type TokenEngine = ReturnType<typeof createTokenEngine>;
