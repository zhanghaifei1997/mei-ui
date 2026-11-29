import { computed, provide, useId, type InjectionKey, type Ref, type WritableComputedRef } from 'vue';
import { useListNavigation, type ListKey, type ListNavigation } from '@/aria/listbox/list-navigation';

/** Shared state of a MeiCommandPalette and its items. */
export interface CommandPaletteContextValue {
  list: ListNavigation;
  /** What is typed in the search row. */
  inputValue: WritableComputedRef<string>;
  /** Match a row's text against the query; decides which rows are shown. */
  matches: (textValue: string) => boolean;
  isOpen: WritableComputedRef<boolean>;
  close: () => void;
  /** Run a row from the keyboard or the pointer: closes the palette, then reports the id. */
  run: (key: ListKey) => void;
  listId: string;
}

export const CommandPaletteContextKey: InjectionKey<CommandPaletteContextValue> = Symbol('MeiCommandPalette');

/**
 * Prop defaults. Vue casts an absent Boolean to `false`, so the controlled
 * `isOpen` / `defaultOpen` default to `undefined` to stay uncontrolled.
 */
export const COMMAND_PALETTE_DEFAULTS = {
  isOpen: undefined,
  open: undefined,
  defaultOpen: undefined,
  shortcut: 'k',
  ariaLabel: '命令面板',
  placeholder: '输入命令或搜索…',
  inputValue: undefined,
  emptyState: '没有匹配的结果',
  footer: undefined,
  modal: true,
} as const;

export function provideCommandPalette(options: {
  inputValue: WritableComputedRef<string>;
  isOpen: WritableComputedRef<boolean>;
  matches: (textValue: string) => boolean;
  close: () => void;
  onAction: (key: ListKey) => void;
}): CommandPaletteContextValue {
  const listId = useId();
  const list = useListNavigation({ idPrefix: listId });
  const context: CommandPaletteContextValue = {
    list,
    listId,
    inputValue: options.inputValue,
    isOpen: options.isOpen,
    matches: options.matches,
    close: options.close,
    run: (key) => {
      options.close();
      options.onAction(key);
    },
  };
  provide(CommandPaletteContextKey, context);
  return context;
}
