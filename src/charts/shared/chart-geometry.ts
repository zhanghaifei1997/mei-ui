/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * Geometry for the chart cards: scales, arcs, ribbons, and the paths a line
 * or an area is drawn with. All in SVG user units.
 */
import { monotonePath, niceTicks, type Point } from '@/charts/dashboard/chart-math';

export { monotonePath, niceTicks };
export type { Point };

export const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

const round = (value: number) => Math.round(value * 100) / 100;
export const print = (point: Point): string => `${round(point.x)} ${round(point.y)}`;

/** A linear scale from [d0, d1] onto [r0, r1]; r0 may be the larger, as on a y axis. */
export function linearScale(domain: [number, number], range: [number, number]): (value: number) => number {
  const [from, to] = domain;
  const [start, end] = range;
  const span = to - from || 1;
  return (value) => start + ((value - from) / span) * (end - start);
}

/** A point on a circle: 0° at twelve o'clock, clockwise. */
export function polar(cx: number, cy: number, r: number, degrees: number): Point {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

/** An arc to stroke from `start` to `end` degrees, clockwise. A whole circle is two half arcs. */
export function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const sweep = clamp(end - start, 0, 360);
  const at = (degrees: number) => print(polar(cx, cy, r, degrees));
  if (sweep >= 360) return `M${at(start)} A${r} ${r} 0 0 1 ${at(start + 180)} A${r} ${r} 0 0 1 ${at(start)}`;
  if (sweep <= 0) return '';
  return `M${at(start)} A${r} ${r} 0 ${sweep > 180 ? 1 : 0} 1 ${at(start + sweep)}`;
}

/**
 * A horizontal band whose top and bottom edges bend from where they are at
 * `x0` to where they are at `x1`: a Sankey ribbon, a funnel's neck.
 */
export function bandPath(x0: number, top0: number, bottom0: number, x1: number, top1: number, bottom1: number, tension = 0.5): string {
  const mid = round(x0 + (x1 - x0) * tension);
  const left = [round(x0), round(top0), round(bottom0)] as const;
  const right = [round(x1), round(top1), round(bottom1)] as const;
  return [
    `M${left[0]} ${left[1]}`,
    `C${mid} ${left[1]} ${mid} ${right[1]} ${right[0]} ${right[1]}`,
    `L${right[0]} ${right[2]}`,
    `C${mid} ${right[2]} ${mid} ${left[2]} ${left[0]} ${left[2]}`,
    'Z',
  ].join(' ');
}

/** A rectangle with rounded corners. */
export function rectPath(x: number, y: number, width: number, height: number, radius: number): string {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  if (r === 0) return `M${round(x)} ${round(y)}H${round(x + width)}V${round(y + height)}H${round(x)}Z`;
  const right = round(x + width);
  const bottom = round(y + height);
  return [
    `M${round(x + r)} ${round(y)}`,
    `H${round(right - r)}`,
    `A${round(r)} ${round(r)} 0 0 1 ${right} ${round(y + r)}`,
    `V${round(bottom - r)}`,
    `A${round(r)} ${round(r)} 0 0 1 ${round(right - r)} ${bottom}`,
    `H${round(x + r)}`,
    `A${round(r)} ${round(r)} 0 0 1 ${round(x)} ${round(bottom - r)}`,
    `V${round(y + r)}`,
    `A${round(r)} ${round(r)} 0 0 1 ${round(x + r)} ${round(y)}`,
    'Z',
  ].join('');
}

/** A line through the points: a monotone curve (it never overshoots a point), or straight segments. */
export function linePath(points: Point[], shape: 'curve' | 'sharp' = 'curve'): string {
  if (points.length === 0) return '';
  if (shape === 'sharp') return points.map((point, index) => `${index === 0 ? 'M' : 'L'}${print(point)}`).join(' ');
  return monotonePath(points);
}

/** What a line encloses between it and `baseline`. */
export function areaUnder(points: Point[], baseline: number, shape: 'curve' | 'sharp' = 'curve'): string {
  if (points.length < 2) return '';
  return `${linePath(points, shape)} L${print(points[points.length - 1]!)} L${round(points[0]!.x)} ${round(baseline)} L${round(points[points.length - 1]!.x)} ${round(baseline)} Z`;
}

/** What a line encloses between an upper edge and the lower edge under it: a stacked band. */
export function areaBetween(upper: Point[], lower: Point[], shape: 'curve' | 'sharp' = 'curve'): string {
  if (upper.length < 2 || lower.length < 2) return '';
  return `${linePath(upper, shape)} ${linePath([...lower].reverse(), shape).replace(/^M/, 'L')} Z`;
}

/** A closed polygon. */
export const polygonPath = (points: Point[]): string => `${points.map((point, index) => `${index === 0 ? 'M' : 'L'}${print(point)}`).join(' ')}Z`;

/** The upper end of a scale that includes every value, with room above the largest; never zero. */
export function ceiling(values: number[], headroom = 0.1): number {
  const max = Math.max(0, ...values);
  return max > 0 ? max * (1 + headroom) : 1;
}

/** The length of the line through the points: the dash it needs to draw itself in. */
export function polylineLength(points: Point[]): number {
  return points.reduce((sum, point, index) => (index === 0 ? sum : sum + Math.hypot(point.x - points[index - 1]!.x, point.y - points[index - 1]!.y)), 0);
}

/** Eased both ways, for widths that grow and arcs that fill. */
export const easeInOut = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** The band a pointer is over, counting from `left` in steps of `band`. */
export function bandIndex(offset: number, left: number, band: number, count: number): number | null {
  if (band <= 0) return null;
  const index = Math.floor((offset - left) / band);
  return offset >= left && index >= 0 && index < count ? index : null;
}

/** A pointer's place inside the element it is over. */
export function offsetIn(event: { currentTarget: EventTarget | null; clientX: number; clientY: number }): Point | null {
  const element = event.currentTarget;
  if (!(element instanceof Element)) return null;
  const box = element.getBoundingClientRect();
  return { x: event.clientX - box.left, y: event.clientY - box.top };
}

/**
 * Which of a row of labels to keep so the ones shown sit at least `min`
 * apart across `width`: all of them where they fit, then every other one,
 * then every third. The first and the last always stay.
 */
export function thinOut<T>(items: T[], width: number, min = 40): T[] {
  if (items.length <= 2 || width <= 0) return items;
  const every = Math.ceil((items.length * min) / width);
  if (every <= 1) return items;
  return items.filter((_, index) => index % every === 0 || index === items.length - 1);
}
