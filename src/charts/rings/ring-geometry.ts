/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * Concentric rings: where each one stands against its goal. The first ring
 * is the outermost; each is drawn from twelve o'clock, clockwise, on a track
 * of its own colour, and caps at its goal.
 */
import { arcPath } from '@/charts/shared/chart-geometry';

export interface RingSlot {
  /** The stroke's centre line, from the middle. */
  radius: number;
  /** The stroke's width. */
  thickness: number;
}

/**
 * Where `count` concentric rings sit in a 200 × 200 box, the first one
 * outermost. Each keeps its thickness; the hole in the middle is what is left.
 */
export function ringSlots(count: number, thickness: number, gap = 4, outer = 84): RingSlot[] {
  const step = thickness + gap;
  return Array.from({ length: count }, (_, index) => ({ radius: outer - thickness / 2 - index * step, thickness }));
}

/** The path of one ring's progress: a share of the whole way round. */
export function ringProgress(radius: number, progress: number): string {
  return arcPath(100, 100, radius, 0, Math.min(1, Math.max(0, progress)) * 360);
}

/** Where a label sits along an arc: the point, and whether the text runs left to right there. */
export function pointOnRing(radius: number, degrees: number): { x: number; y: number; flipped: boolean } {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return { x: 100 + radius * Math.cos(angle), y: 100 + radius * Math.sin(angle), flipped: degrees > 180 };
}
