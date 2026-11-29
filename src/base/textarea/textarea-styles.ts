import { sortCx } from '@/utils/cx';
import type { InputSize } from '@/base/input/input-styles';

/**
 * Ported from BoardUI `components/base/textarea/textarea.tsx` (MIT).
 *
 * Textarea's field shell. It matches Input's insets, so a stacked input and
 * textarea share one edge: 8px shell + 4px on the control = 12px to the text
 * (10px at `small`).
 */
export type TextareaResize = 'none' | 'vertical';

export const textareaStyles = sortCx({
  field: [
    'relative flex w-full flex-col',
    'rounded-2lg',
    'bg-background-tertiary-default text-foreground-icon-tertiary',
    'ring-2 ring-inset ring-transparent',
    'transition-[background-color,box-shadow,color] duration-[var(--input-transition-ms)] ease',
  ].join(' '),

  fieldSize: {
    medium: 'p-2',
    small: 'px-1.5 py-2',
  },

  textarea: [
    'block w-full min-w-0 bg-transparent border-0 outline-none m-0 p-0 px-1',
    'font-sans text-body-regular text-text-primary',
    'placeholder:text-text-tertiary',
    'focus:placeholder:text-text-primary',
    'disabled:text-input-disabled-text disabled:placeholder:text-input-disabled-text',
    'disabled:cursor-not-allowed',
    'aria-invalid:placeholder:text-text-error-placeholder',
  ].join(' '),

  resize: {
    none: 'resize-none',
    vertical: 'resize-y',
  },

  footer: 'flex w-full items-start justify-between gap-3',
  count: 'ms-auto shrink-0 pt-px text-caption-1-medium text-text-tertiary tabular-nums',
});

/** Fallback line box for `text-body-regular` (14/20) before styles resolve. */
export const TEXTAREA_FALLBACK_LINE_HEIGHT = 20;

/** Prop defaults of MeiTextareaBase. */
export const TEXTAREA_BASE_DEFAULTS = {
  size: undefined,
  rows: 3,
  autoResize: false,
  maxRows: undefined,
  resize: 'vertical',
} as const;

export type { InputSize };
