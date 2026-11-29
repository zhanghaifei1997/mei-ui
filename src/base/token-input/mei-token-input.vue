<script lang="ts">
/**
 * Ported from BoardUI `components/base/token-input/token-input.tsx` (MIT).
 *
 * Token Input: a text field with atomic tokens, like the files, people and
 * commands in an AI prompt, and suggestion menus that open on "@", "/" or any
 * trigger you define.
 *
 *   <MeiTokenInput
 *     v-model="value"
 *     aria-label="消息"
 *     placeholder="随便问点什么，@ 添加文件，/ 使用命令"
 *     :triggers="[
 *       { char: '@', type: 'file', title: '文件', items: files },
 *       { char: '/', type: 'command', title: '命令', boundary: 'start', tone: 'accent', items: commands },
 *     ]"
 *     @submit="(value) => send(toText(value))"
 *   />
 *
 * The value is text and tokens in order (`TokenInputValue`); `toText` writes
 * it as `[@label](type:value)` text for a request, a form or a draft, and
 * `fromText` reads that back. A token is one character to the caret: arrows
 * cross it in one press, Backspace removes it whole (or selects it first, or
 * turns it back into its text, with `tokenDeletion`), and copy and paste keep
 * it. Typing, deleting, pasting and undo run through the field's own history,
 * so Cmd+Z restores a removed token, and input methods compose as usual.
 *
 * A trigger opens its menu when a person types it at a word start (or only at
 * the very start, with `boundary: "start"`), filters as they type, and closes
 * when nothing matches, the caret leaves the match, or they press outside.
 * Arrows move the highlight while focus and caret stay in the field, Enter
 * or Tab inserts the highlighted item, and Escape dismisses that match until
 * its trigger is retyped; Ctrl+Space opens it again.
 *
 * The behaviour comes from vercel-labs/ui's TokenInput and TriggerMenu at
 * commit 724a7d6c2d0c (Apache-2.0): the value model, matching, undo stack,
 * contenteditable view and editing layer live in the sibling files, each
 * headed with its source, and `token-input-engine.ts` follows its
 * token-input-api.ts and trigger-menu-levels.ts. The menu is MeiUI's own
 * floating panel and list navigation, styled as BoardUI's compact dropdown.
 *
 * `v-model` is the value; `@value-change` and `@submit` report edits and
 * submits. `renderItem` / `renderToken` take Vue render functions (vnodes).
 */
import type { VNodeChild } from 'vue';
import type { Token, TokenCodec, TokenInputValue } from './token-input-model';
import type { TokenTrigger } from './token-input-engine';
import type { TokenInputChangeReason } from './token-input-editing';
import type { UndoStackOptions } from './undo-stack';

export interface TokenInputChangeDetails {
  reason: TokenInputChangeReason;
  /** Tokens the change removed. */
  removed: Token[];
  event?: Event;
}

export interface TokenInputHandle {
  /** The editable element. */
  element: HTMLElement | null;
  focus: (options?: { at?: 'start' | 'end' }) => void;
  /** Inserts text, a token (with a space after it) or a value at the caret, or at the end. One undo step. */
  insert: (content: string | Omit<Token, 'id'> | TokenInputValue, options?: { at?: 'caret' | 'end' }) => boolean;
  clear: () => boolean;
  getValue: () => TokenInputValue;
  undo: () => boolean;
  redo: () => boolean;
}

export interface TokenInputProps {
  /** Controlled value (`v-model`). */
  modelValue?: TokenInputValue;
  /** React Aria spelling of the controlled value. */
  value?: TokenInputValue;
  defaultValue?: TokenInputValue;
  /** "enter": Enter submits and Shift+Enter breaks the line. "mod+enter": Cmd/Ctrl+Enter submits. Default "enter". */
  submitShortcut?: 'enter' | 'mod+enter';
  /**
   * False makes a one-line field, like an input in a pill composer: Enter
   * always submits, pasted line breaks become spaces, and long text scrolls
   * sideways with the caret kept in view. Default true.
   */
  multiline?: boolean;
  /** Backspace or Delete next to a token: removes it, selects it first, or turns it back into its text. Default "whole". */
  tokenDeletion?: 'whole' | 'select' | 'revert';
  /** What a copy puts in plain text: codec text that pastes back as tokens, or the labels. Default "codec". */
  copy?: 'codec' | 'label';
  /** Token ↔ text conversion. Default `[@label](type:value)`. */
  codec?: TokenCodec;
  /** The suggestion menus, one per trigger character. */
  triggers?: TokenTrigger[];
  /** Custom content inside each token's chip. Default: its icon and label. */
  renderToken?: (token: Token) => VNodeChild;
  /** What screen readers hear after a token's label. Default its type, like "file". */
  getTokenDescription?: (token: Token) => string;
  /** Undo depth and how long typing joins one step. */
  history?: UndoStackOptions;
  placeholder?: string;
  ariaLabel?: string;
  ariaLabelledby?: string;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  autoFocus?: boolean;
  /** The suggestion menu's panel. */
  menuClassName?: string;
}

const MENU_KEYS: Record<string, 'next' | 'prev' | 'last' | 'first'> = {
  ArrowDown: 'next',
  ArrowUp: 'prev',
  PageDown: 'last',
  PageUp: 'first',
};
</script>

<script setup lang="ts">
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useId, watch } from 'vue';
import { render as renderVNode } from 'vue';
import { useListNavigation } from '@/aria/listbox/list-navigation';
import { provideFloatingAnchor } from '@/aria/island';
import { cx } from '@/utils/cx';
import MeiTokenChip from './mei-token-chip.vue';
import MeiTokenSuggestionMenu from './mei-token-suggestion-menu.vue';
import { bindTokenEditing } from './token-input-editing';
import { createTokenEngine, normalizedOnce, tokenHostClassName, type EngineProps, type Menu, type TokenEngine } from './token-input-engine';
import { defaultCodec, valueLength, type TextRange } from './token-input-model';
import { createTokenView, type TokenHost, type TokenView } from './token-input-view';
import { useSuggestions } from './use-suggestions';

defineOptions({ name: 'MeiTokenInput', inheritAttrs: false });

const props = withDefaults(defineProps<TokenInputProps>(), {
  modelValue: undefined,
  value: undefined,
  submitShortcut: 'enter',
  multiline: true,
  tokenDeletion: 'whole',
  copy: 'codec',
  codec: () => defaultCodec,
  isDisabled: false,
  isReadOnly: false,
});
const emit = defineEmits<{
  'update:modelValue': [value: TokenInputValue, details: TokenInputChangeDetails];
  valueChange: [value: TokenInputValue, details: TokenInputChangeDetails];
  submit: [value: TokenInputValue];
}>();
const attrs = useAttrs();

const controlled = () => (props.modelValue !== undefined ? props.modelValue : props.value);
const hasTriggers = computed(() => Boolean(props.triggers?.length));

const elementRef = shallowRef<HTMLElement | null>(null);
const anchorRef = shallowRef<HTMLElement | null>(null);
let view: TokenView | null = null;
const hosts = shallowRef<TokenHost[]>([]);
const empty = ref(true);
const menu = shallowRef<Menu | null>(null);
const status = ref('');

const engineProps = (): EngineProps => ({
  onValueChange: (value, details) => {
    emit('update:modelValue', value, details);
    emit('valueChange', value, details);
  },
  onSubmit: (value) => emit('submit', value),
  submitShortcut: props.submitShortcut,
  multiline: props.multiline,
  tokenDeletion: props.tokenDeletion,
  copy: props.copy,
  codec: props.codec,
  triggers: props.triggers,
  getTokenDescription: props.getTokenDescription,
  historyOptions: props.history,
  isDisabled: props.isDisabled,
  isReadOnly: props.isReadOnly,
});

// The editor's state lives outside Vue; see createTokenEngine.
const engine: TokenEngine = createTokenEngine({
  initial: normalizedOnce(controlled() ?? props.defaultValue ?? []),
  props: engineProps,
  view: () => view,
  element: () => elementRef.value,
  setEmpty: (next) => {
    empty.value = next;
  },
  setMenu: (next) => {
    menu.value = next;
  },
  setStatus: (update) => {
    status.value = update(status.value);
  },
});
empty.value = valueLength(engine.latest()) === 0;

/* Chips: each token's host is a render target of its own, like React's portals. */
const renderChips = () => {
  for (const { token, host } of hosts.value) {
    renderVNode(h(MeiTokenChip, { token, custom: props.renderToken }), host);
  }
};

let unbind: (() => void) | undefined;

/* The menu hangs under the trigger character, so it stays put while the
   query grows. The anchor is a zero-width span at the trigger's caret box. */
const positionAnchor = (start: number) => {
  const anchor = anchorRef.value;
  const rect = view?.rectAt(start);
  const box = anchor?.offsetParent?.getBoundingClientRect();
  if (!rect || !box || !anchor) return;
  anchor.style.left = `${rect.x - box.x}px`;
  anchor.style.top = `${rect.y - box.y}px`;
  anchor.style.height = `${rect.height}px`;
};

const trigger = computed(() => (menu.value ? props.triggers?.[menu.value.rule] : undefined));
const loaded = useSuggestions(() => trigger.value, () => menu.value);
const menuOpen = computed(() => !!menu.value && !!trigger.value && (loaded.value.items.length > 0 || loaded.value.loading || !!trigger.value.emptyState));

const listId = useId();
const list = useListNavigation({ idPrefix: listId });
provideFloatingAnchor(anchorRef);

watch(
  () => menu.value?.match.start ?? null,
  async (start) => {
    if (start === null) return;
    await nextTick();
    positionAnchor(start);
  },
  { flush: 'post' },
);

// An open menu's keys win over the editor's own, like Enter sending a
// prompt: caught in the capture phase, before the editing layer sees them.
const onCaptureKey = (event: KeyboardEvent) => {
  const element = elementRef.value;
  if (!element || !hasTriggers.value) return;
  if (!element.contains(event.target as Node) || event.isComposing || event.keyCode === 229) return;
  if (event.key === ' ' && event.ctrlKey && !event.metaKey) {
    if (engine.reopen()) event.preventDefault();
    return;
  }
  if (!engine.current() || !menuOpen.value) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    engine.end({ dismiss: true });
    return;
  }
  if (event.key === 'Enter' || (event.key === 'Tab' && !event.shiftKey)) {
    // The highlighted row; nothing highlighted means the first one.
    const items = loaded.value.items;
    const item = items.find((entry) => entry.id === list.activeKey.value) ?? items.find((entry) => !entry.isDisabled);
    if (!item) return;
    event.preventDefault();
    event.stopPropagation();
    engine.choose(item);
  }
};

// Arrows and Page keys move the menu's highlight; focus and the caret stay in the field.
const onKeydown = (event: KeyboardEvent) => {
  if (!menuOpen.value) return;
  const direction = MENU_KEYS[event.key];
  if (!direction) return;
  event.preventDefault();
  list.navigate(direction);
  list.scrollActiveIntoView();
};

onMounted(() => {
  const element = elementRef.value;
  if (element) {
    view = createTokenView(element, {
      describe: engine.describe,
      hostClassName: tokenHostClassName,
      onHosts: () => {
        hosts.value = view?.hosts() ?? [];
        renderChips();
        // Chips get their label a render later, which widens them; a one-line
        // field checks the caret is still in view once they have.
        nextTick(() => engine.revealSelection());
      },
    });
    engine.render();
    unbind = bindTokenEditing(element, view, engine);
    element.ownerDocument.addEventListener('keydown', onCaptureKey, true);
  }
  if (props.autoFocus) engine.focus('end');
});

onBeforeUnmount(() => {
  elementRef.value?.ownerDocument.removeEventListener('keydown', onCaptureKey, true);
  unbind?.();
  view?.destroy();
  view = null;
});

// A controlled value that differs from what the field last committed.
watch(
  () => controlled(),
  (value) => {
    if (value === undefined) return;
    engine.setFromOutside(normalizedOnce(value));
  },
  { flush: 'post' },
);
// The chips follow a changed `renderToken`
watch(
  () => props.renderToken,
  () => renderChips(),
);

const onEditorBlur = (event: FocusEvent) => {
  const element = event.currentTarget as HTMLElement;
  // Like an input, a one-line field shows its start again once left.
  if (!props.multiline && element.ownerDocument.activeElement !== element) element.scrollLeft = 0;
};

defineExpose<TokenInputHandle>({
  get element() {
    return elementRef.value;
  },
  focus: (options) => engine.focus(options?.at),
  insert: (content, options) => {
    const length = valueLength(engine.latest());
    const range: TextRange = options?.at === 'end' ? { start: length, end: length } : (engine.selection() ?? { start: length, end: length });
    return engine.insertAt(range, content, 'imperative');
  },
  clear: () => engine.commit([], { reason: 'imperative', selection: { start: 0, end: 0 } }),
  getValue: () => engine.latest(),
  undo: () => engine.undo(),
  redo: () => engine.redo(),
});

const editorClasses = computed(() =>
  cx(
    'relative min-h-5 w-full cursor-text text-body-regular text-text-primary caret-accent-500 outline-none',
    props.multiline
      ? 'overflow-y-auto break-words whitespace-pre-wrap'
      : 'h-5 overflow-x-auto overflow-y-hidden whitespace-pre [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
    'data-[empty]:before:pointer-events-none data-[empty]:before:absolute data-[empty]:before:text-text-tertiary data-[empty]:before:content-[attr(aria-placeholder)]',
    'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
    attrs.class as string | undefined,
  ),
);
</script>

<template>
  <div class="relative min-w-0" data-slot="token-input">
    <div
      ref="elementRef"
      role="textbox"
      :aria-multiline="props.multiline"
      :aria-label="props.ariaLabel"
      :aria-labelledby="props.ariaLabelledby"
      :aria-placeholder="props.placeholder"
      :aria-disabled="props.isDisabled || undefined"
      :aria-readonly="props.isReadOnly || undefined"
      :aria-autocomplete="hasTriggers ? 'list' : undefined"
      :aria-haspopup="hasTriggers ? 'menu' : undefined"
      :aria-controls="menuOpen ? listId : undefined"
      :aria-activedescendant="menuOpen ? list.activeId.value : undefined"
      :contenteditable="!isDisabled"
      spellcheck="true"
      :tabindex="props.isDisabled ? -1 : 0"
      :data-empty="empty || undefined"
      :data-disabled="props.isDisabled || undefined"
      :class="editorClasses"
      @keydown="onKeydown"
      @blur="onEditorBlur"
    />
    <MeiTokenSuggestionMenu
      v-if="hasTriggers"
      :open="menuOpen"
      :trigger="trigger"
      :loaded="loaded"
      :list-id="listId"
      :list="list"
      :menu-class-name="props.menuClassName"
      @choose="engine.choose"
      @dismiss="engine.end()"
    />
    <span ref="anchorRef" aria-hidden="true" class="pointer-events-none absolute w-0" />
    <span role="status" class="sr-only">{{ status }}</span>
  </div>
</template>
