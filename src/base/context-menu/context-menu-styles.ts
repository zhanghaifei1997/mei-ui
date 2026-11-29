/**
 * Ported from BoardUI `components/base/context-menu/context-menu.tsx` (MIT).
 *
 * The context menu's panel: its compact look (a 14px-radius panel with 4px
 * padding, 32px rows with 20px icons) and the shared menu motion (150ms fade,
 * scale 0.95, 2px blur) grown from the pointer.
 */
import { cx } from '@/utils/cx';

export const CONTEXT_MENU_PANEL = [
  'z-(--z-index-floating) flex min-w-52 max-w-[calc(100vw-32px)] flex-col overflow-hidden outline-none',
  'rounded-[14px] border border-border-button-default bg-background-primary-default shadow-dropdown',
  'origin-(--trigger-anchor-point) transition-[opacity,scale,filter] duration-150 ease-out',
  'data-[entering]:opacity-0 data-[exiting]:opacity-0',
  'motion-safe:data-[entering]:scale-95 motion-safe:data-[entering]:blur-[2px]',
  'motion-safe:data-[exiting]:scale-95 motion-safe:data-[exiting]:blur-[2px]',
].join(' ');

/** The scrolling list inside a panel: 4px padding, rows 4px apart, thin scrollbar. */
export const CONTEXT_MENU_LIST = 'flex min-h-0 flex-col gap-1 overflow-y-auto overscroll-contain p-1 outline-none [scrollbar-width:thin]';

export type { cx };
