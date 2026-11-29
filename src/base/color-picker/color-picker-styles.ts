import { convertToHsb, parseColor, type HSBColor } from 'reka-ui';
import { cx } from '@/utils/cx';

/**
 * Ported from BoardUI `components/base/color-picker/color-picker.tsx` (MIT).
 * Promoted from the theme customizer's picker, with its look: a saturation and
 * brightness field and a hue rail, both with the slider's white embossed
 * thumb, and a hex row on the input's tertiary surface.
 */

/** The slider's white embossed thumb. Its fill (the colour under it) is set inline. */
export const COLOR_THUMB_CLASS = cx(
  'size-4 rounded-full border border-white shadow-[0_2px_4px_rgb(0_0_0/0.18),inset_0_0_0_1px_rgb(0_0_0/0.06)]',
  'transition-[scale] duration-150 ease-out data-[dragging]:scale-110',
  'data-[focus-visible]:ring-2 data-[focus-visible]:ring-border-focus-ring data-[focus-visible]:ring-offset-2',
);

/** The inset hairline that keeps light colours from melting into the page. */
export const COLOR_HAIRLINE_CLASS = 'pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)]';

export const COLOR_CHECKERBOARD_CLASS =
  'bg-[repeating-conic-gradient(#e6e6e6_0%_25%,#ffffff_0%_50%)] bg-[length:8px_8px] dark:bg-[repeating-conic-gradient(#3a3a3a_0%_25%,#262626_0%_50%)]';

/**
 * The colour as an HSB object, which is what the saturation/brightness area
 * and the hue rail must be given: handed a plain hex string, Reka normalises
 * it to RGB and then reads "saturation" as the *HSL* one (91% for #3b82f6
 * instead of 76%), so the thumb lands in the wrong place.
 */
export function toHsbColor(color: string): HSBColor {
  try {
    return convertToHsb(parseColor(color));
  } catch {
    return { space: 'hsb', h: 0, s: 0, b: 0, alpha: 1 };
  }
}

/** The hue of a CSS colour string, in degrees (0–360); `0` if it can't be read. */
export function hueOf(color: string): number {
  return toHsbColor(color).h;
}

/** The pure hue of a colour, as the hue rail's thumb is filled with. */
export function hueColor(color: string): string {
  return `hsl(${hueOf(color)} 100% 50%)`;
}
