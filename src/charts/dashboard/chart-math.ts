/**
 * The chart maths behind MeiUI's chart cards — what Recharts does upstream,
 * reduced to what those two cards draw: a monotone cubic through the points
 * (d3's `curveMonotoneX`, Recharts' `type="monotone"`), nice axis ticks, and
 * a category scale.
 */
import { formatCurrency, formatDate, formatMonth, formatNumber } from '@/foundations/format';

export interface Point {
  x: number;
  y: number;
}

/** A cubic through `points` that never overshoots a point: monotone in x, as d3's curveMonotoneX. */
export function monotonePath(points: Point[], close = false): string {
  const n = points.length;
  if (n === 0) return '';
  if (n === 1) return `M ${points[0]!.x} ${points[0]!.y}`;
  const x = points.map((point) => point.x);
  const y = points.map((point) => point.y);

  // Secant slopes, then the tangent at every point. Two points may share an x
  // (before the plot has been measured); that segment is simply flat.
  const d: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = x[i + 1]! - x[i]!;
    d.push(dx === 0 ? 0 : (y[i + 1]! - y[i]!) / dx);
  }
  const m: number[] = new Array(n).fill(0);
  m[0] = d[0]!;
  m[n - 1] = d[n - 2]!;
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1]! * d[i]! <= 0 ? 0 : (d[i - 1]! + d[i]!) / 2;

  // Fritsch–Carlson: no tangent may be more than three times its secant
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i]! / d[i]!;
    const b = m[i + 1]! / d[i]!;
    const s = a * a + b * b;
    if (s > 9) {
      const t = 3 / Math.sqrt(s);
      m[i] = t * a * d[i]!;
      m[i + 1] = t * b * d[i]!;
    }
  }

  let path = `M ${x[0]} ${y[0]}`;
  for (let i = 0; i < n - 1; i++) {
    const dx = (x[i + 1]! - x[i]!) / 3;
    path += ` C ${x[i]! + dx} ${y[i]! + m[i]! * dx}, ${x[i + 1]! - dx} ${y[i + 1]! - m[i + 1]! * dx}, ${x[i + 1]} ${y[i + 1]}`;
  }
  if (close && n > 1) path += ` L ${x[n - 1]} ${y[n - 1]}`;
  return path;
}

/** Round numbers for an axis: the step is 1, 2 or 5 times a power of ten, so the labels stay short. */
export function niceStep(raw: number): number {
  if (!(raw > 0)) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  for (const base of [1, 2, 5, 10]) {
    if (base * magnitude >= raw) return base * magnitude;
  }
  return 10 * magnitude;
}

/** Up to `count` ticks from 0 up to `max`, never past it. */
export function niceTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0];
  const step = niceStep(max / (count - 1));
  const ticks = [];
  for (let value = 0; value <= max + 1e-9; value += step) ticks.push(value);
  return ticks;
}

/**
 * A category scale, as Recharts lays out a bar chart: each category gets a
 * band of the plot width; `categoryGap` is the share of it left empty, and
 * `gap` the space between the bars of one category.
 */
export function bandScale(width: number, count: number, categoryGap: number, gap: number, series: number) {
  const band = count > 0 ? width / count : width;
  const group = band * (1 - categoryGap);
  const barWidth = series > 0 ? (group - gap * (series - 1)) / series : group;
  const start = (index: number) => index * band + (band - group) / 2;
  return { band, group, barWidth, start, center: (index: number) => index * band + band / 2 };
}

/** A bar with only its top corners rounded — Recharts' `radius={[r, r, 0, 0]}`. */
export function roundedTopBar(x: number, y: number, width: number, height: number, radius: number): string {
  const r = Math.min(radius, width / 2, height);
  const bottom = y + height;
  const right = x + width;
  return `M ${x} ${bottom} L ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} L ${right - r} ${y} Q ${right} ${y} ${right} ${y + r} L ${right} ${bottom} Z`;
}

/** `1,680` → `1700`, `600` → `600`, `23,400` → `2.3万`. */
export function formatK(value: number): string {
  return formatNumber(value, { notation: 'compact', maximumFractionDigits: 1 });
}

/** `1,680` → `¥1700`, `600` → `¥600`, `23,400` → `¥2.3万`, as the revenue axis writes it. */
export function formatKMoney(value: number): string {
  return formatCurrency(value, { notation: 'compact', maximumFractionDigits: 1 });
}

export function describeDelta(current: number, previous: number): { label: string; color: 'neutral' | 'lime' | 'rose' } {
  if (previous === 0) return { label: '新增', color: 'neutral' };
  const change = ((current - previous) / previous) * 100;
  const rounded = Math.round(change * 10) / 10;
  if (rounded === 0) return { label: '0%', color: 'neutral' };
  return { label: `${rounded > 0 ? '+' : ''}${rounded}%`, color: rounded > 0 ? 'lime' : 'rose' };
}

/** The months as an axis writes them: `1月` … `12月`. */
export const MONTHS: string[] = Array.from({ length: 12 }, (_, index) => formatMonth(index + 1));
/** The same months in full, as a headline writes them: `一月` … `十二月`. */
export const MONTHS_FULL: string[] = Array.from({ length: 12 }, (_, index) => formatDate(new Date(2026, index, 1), { style: 'month' }));

/** The month a short axis label names, in full. */
export function fullMonth(label: string): string | null {
  const index = MONTHS.indexOf(label);
  return index >= 0 ? MONTHS_FULL[index]! : null;
}
