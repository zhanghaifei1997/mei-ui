/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * What the chart cards share: the shape of a range, a series and a tile, the
 * palette they are drawn in, and how figures are written out.
 */
import type { Component } from 'vue';
import { formatNumber } from '@/foundations/format';

/* ----------------------------------------------------------- colours */

/** One of the nine palette colours by name, `neutral`, or any CSS colour. */
export type ChartColor = 'chart-1' | 'chart-2' | 'chart-3' | 'chart-4' | 'chart-5' | 'chart-6' | 'chart-7' | 'chart-8' | 'chart-9' | 'neutral' | (string & {});

/** The palette in the order the cards cycle it when a series names no colour. */
export const CHART_CYCLE: ChartColor[] = ['chart-2', 'chart-6', 'chart-5', 'chart-3', 'chart-8', 'chart-1', 'chart-7', 'chart-4', 'chart-9'];

/** A palette colour's CSS variable, with the prefix MeiUI's tokens carry. */
const paletteToken = (color: string, active: boolean): string | undefined => {
  if (color === 'neutral') return 'var(--mei-color-chart-neutral)';
  const match = color.match(/^chart-([1-9])$/);
  if (!match) return undefined;
  return `var(--mei-color-chart-${match[1]}${active ? '-active' : ''})`;
};

/**
 * A colour to draw with: a palette name becomes its token, anything else is
 * taken as written — with the prefix put onto the tokens a host hands in as
 * `var(--color-…)`, the way the docs spell them.
 */
export function chartColor(color: ChartColor | undefined, index = 0, active = false): string {
  const named = color ?? CHART_CYCLE[index % CHART_CYCLE.length]!;
  return paletteToken(named, active) ?? named.replace(/var\(--(?!mei-)/g, 'var(--mei-');
}

/** Whether a colour is one of the palette's, where an "active" shade exists to darken to on hover. */
export const hasActiveShade = (color: ChartColor | undefined): boolean => color === undefined || paletteToken(color, false) !== undefined;

/** A track to draw an arc on, in the colour's own hue. */
export const trackColor = (color: string): string => `color-mix(in oklab, ${color} 14%, transparent)`;

/* ------------------------------------------------------ data shapes */

/** One period a card can show. A card's own range type adds what changes with it. */
export interface ChartRange {
  id: string;
  label: string;
}

/** One set of values, drawn in one colour. */
export interface ChartSeries<Key extends string = string> {
  key: Key;
  label: string;
  color?: ChartColor;
}

/** A figure under the chart, one per series, stage or ring. */
export interface ChartTile {
  label: string;
  /** A note after the label: "合计", "平均". */
  caption?: string;
  value?: string;
  color?: ChartColor;
  icon?: Component;
  /** Drawn as the tile the chart is hovering. */
  active?: boolean;
}

/* ---------------------------------------------------------- figures */

/** "94,700". */
export const formatInteger = (value: number): string => formatNumber(Math.round(value));

/** "1.4万", "150万", "1700", "550": short enough for an axis, counted the Chinese way. */
export function formatCompact(value: number, digits = 1): string {
  return formatNumber(value, { notation: 'compact', maximumFractionDigits: digits });
}

/** A fraction as a percentage: 0.61 reads "61%". */
export const formatPercent = (fraction: number, digits = 0): string => `${(fraction * 100).toFixed(digits)}%`;

/** Minutes as "1小时45分", "45分钟", "2小时". */
export function formatDuration(minutes: number): string {
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours === 0) return `${rest}分钟`;
  return rest === 0 ? `${hours}小时` : `${hours}小时${rest}分`;
}

/** The chip beside a figure: a fraction reads "+8.2%", a negative one "-3.6%" in rose. */
export function describeFraction(delta: number): { label: string; color: 'lime' | 'rose' | 'neutral' } {
  if (!Number.isFinite(delta) || delta === 0) return { label: '0%', color: 'neutral' };
  const label = `${delta > 0 ? '+' : ''}${(delta * 100).toFixed(1)}%`;
  return { label, color: delta > 0 ? 'lime' : 'rose' };
}

/** The share of a total, as a fraction; never a division by zero. */
export const share = (value: number, total: number): number => (total > 0 ? value / total : 0);

/* ---------------------------------------------------------- ranges */

/** The range a card shows: the one chosen among `ranges`, or the single `range` label. */
export function findRange<T extends ChartRange>(ranges: T[] | undefined, id: string | undefined): T | undefined {
  if (!ranges?.length) return undefined;
  return ranges.find((range) => range.id === id) ?? ranges[0];
}

/** The range `step` places away, stopping at either end. */
export function stepRange<T extends ChartRange>(ranges: T[] | undefined, id: string | undefined, step: number): T | undefined {
  const current = findRange(ranges, id);
  if (!ranges?.length || !current) return undefined;
  return ranges[Math.min(ranges.length - 1, Math.max(0, ranges.indexOf(current) + step))];
}
