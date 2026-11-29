import { cx, sortCx } from '@/utils/cx';

/**
 * Ported from BoardUI `components/base/input/input.tsx` (MIT).
 * Figma source: Board UI → Input (node 3665:1849).
 */
export type InputSize = 'medium' | 'small';

export const inputStyles = sortCx({
  field: [
    'relative flex w-full items-center',
    'rounded-2lg',
    'bg-background-tertiary-default text-foreground-icon-tertiary',
    'ring-2 ring-inset ring-transparent',
    'transition-[background-color,box-shadow,color] duration-[var(--input-transition-ms)] ease',
  ].join(' '),

  fieldSize: {
    medium: 'p-2', // 8px all sides → h auto = 36
    small: 'h-8 px-1.5 py-2', // 32 / 6 / 8
  },

  // When a leadingAddon is present (Phone basic): tighten left padding.
  fieldWithAddonSize: {
    medium: 'h-9 ps-1 pe-2 py-2', // 36 / 4 / 8 / 8
    small: 'h-8 ps-1 pe-1.5 py-2',
  },

  content: 'flex w-full items-center gap-2 min-w-0',
  leftSection: 'flex flex-1 items-center gap-0.5 min-w-0',

  input: [
    'min-w-0 flex-1 bg-transparent border-0 outline-none p-0 m-0',
    'font-sans text-body-regular text-text-primary',
    'placeholder:text-text-tertiary',
    'focus:placeholder:text-text-primary',
    'disabled:text-input-disabled-text disabled:placeholder:text-input-disabled-text',
    'disabled:cursor-not-allowed',
    'aria-invalid:placeholder:text-text-error-placeholder',
  ].join(' '),

  icon: 'size-5 shrink-0',
});

/** The editable element's own classes (type, placeholder and disabled colours). */
export const inputElementClassName = inputStyles.input;

/** The field shell's state for a computed className. */
export interface InputFieldState {
  isFocusWithin: boolean;
  isHovered: boolean;
  isDisabled: boolean;
  isInvalid: boolean;
}

/**
 * The field shell's classes for a state. InputBase uses it, and so do fields
 * whose editable part isn't an `<input>` (Time Field's segments).
 */
export function inputFieldClassName(
  { isFocusWithin, isHovered, isDisabled, isInvalid }: InputFieldState,
  size: InputSize = 'medium',
  hasAddon = false,
) {
  return cx(
    inputStyles.field,
    hasAddon ? inputStyles.fieldWithAddonSize[size] : inputStyles.fieldSize[size],
    // Hover: idle, no focus, no disabled, no invalid
    isHovered && !isFocusWithin && !isDisabled && !isInvalid && 'ring-border-button-hover',
    // Focus wins over hover
    isFocusWithin && !isDisabled && !isInvalid && 'ring-border-button-active',
    // Disabled
    isDisabled && 'bg-input-disabled-background text-input-disabled-foreground',
    // Invalid
    isInvalid && 'bg-background-tertiary-error text-foreground-icon-error',
  );
}

/** HintText's classes. Input's `errorMessage` reuses the invalid look. */
export function hintTextClassName(isInvalid: boolean, className?: string) {
  return cx('pt-px text-caption-1-medium text-text-secondary', isInvalid && 'text-text-error-primary', className);
}
