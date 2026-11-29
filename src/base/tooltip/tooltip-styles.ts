import { cx, sortCx } from '@/utils/cx';

/** Ported from BoardUI `components/base/tooltip/tooltip.tsx` (MIT). */

export type TooltipSize = 'sm' | 'md';

/** Surface sizes: sm → px 10 py 6, Caption 1/Medium; md → px 12 py 8, Body 1/Medium. */
export const tooltipSizes = sortCx({
  sm: 'px-2.5 py-1.5 text-caption-1-medium',
  md: 'px-3 py-2 text-body-medium rounded-2lg',
});

export interface TooltipCaret {
  width: number;
  height: number;
  path: string;
  shadow: string;
}

/**
 * One hand-drawn caret per placement instead of a single path rotated with
 * CSS `transform`. Rotating a non-square (12×7) SVG changes its *visual*
 * footprint (7×12 at 90°) but not its *layout* box — `transform` never
 * affects layout — so a rotated triangle leaves a real ~2.5px gap between
 * itself and the tooltip body for `left`/`right`. Each entry below instead
 * has `width`/`height` matching its own true rendered footprint, so the
 * layout box is always exactly right — no transform, no gap.
 *
 * Each path is left open on the edge touching the tooltip body (no "Z", so
 * only the two other edges get a stroke), and `shadow` points further along
 * the direction the tip already points — past the tip, never back toward the
 * body.
 */
export const TOOLTIP_CARETS: Record<'top' | 'bottom' | 'left' | 'right', TooltipCaret> = {
  top: { width: 12, height: 7, path: 'M0 0 L6 6 L12 0', shadow: '0 1.5px 1px' },
  bottom: { width: 12, height: 7, path: 'M0 7 L6 1 L12 7', shadow: '0 -1.5px 1px' },
  // left/right carets stick out sideways from the body; their shadow should
  // still fall *downward* (light-from-top, matching the body's shadow-dropdown)
  // rather than horizontally, which read as floating.
  left: { width: 7, height: 12, path: 'M0 0 L6 6 L0 12', shadow: '0 1.5px 1px' },
  right: { width: 7, height: 12, path: 'M7 0 L1 6 L7 12', shadow: '0 1.5px 1px' },
};

/** The caret `MeiOverlayArrow` exposes a placement for; unknown sides fall back to `top`. */
export function caretFor(placement: string): TooltipCaret {
  return TOOLTIP_CARETS[placement.split(' ')[0] as keyof typeof TOOLTIP_CARETS] ?? TOOLTIP_CARETS.top;
}

/** The tooltip surface. */
export const TOOLTIP_SURFACE = cx(
  'pointer-events-none z-(--z-index-tooltip) max-w-[240px] select-none rounded-lg border border-border-button-default bg-background-primary-default text-text-primary shadow-dropdown',
  // Blur + scale in/out. `data-entering` is set on mount then removed (transition
  // to base), and the element stays mounted while `data-exiting` is set so the
  // same transition plays in reverse. The `transition` utility covers scale,
  // filter (blur) and opacity.
  'transition duration-200 ease-out',
  'data-[entering]:scale-90 data-[entering]:opacity-0 data-[entering]:blur-[4px]',
  'data-[exiting]:scale-90 data-[exiting]:opacity-0 data-[exiting]:blur-[4px]',
);

/** Classes shared by the caret SVG in Tooltip and Popover. */
export const TOOLTIP_CARET_CLASS =
  'block overflow-visible fill-background-primary-default stroke-border-button-default';
