/**
 * Ported from BoardUI `components/application/medical/medical-data.ts` (MIT).
 *
 * Shared mock-activity data for the medical profile template — the Most
 * active days calendar and the Activity rings card both read from here so
 * a day's mini rings and the big Activity chart always show the same
 * fractions when that day is selected.
 */
import { formatNumber } from '@/foundations/format';

export const YEAR = 2026;

/** 月份名，中文习惯：`1月` … `12月`。 */
export const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

/** Same small hash-combine technique used elsewhere in this codebase
 *  (`calendar-data.ts`'s `hashString`, `ContributionsCard`'s `hashCell`) —
 *  deterministic per (month, day, ring) so values are stable across
 *  renders/SSR instead of using `Math.random`. */
export function hash(seed: number) {
  let h = Math.imul(seed ^ 0x9e3779b9, 2654435761);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Ring fill fraction for a given day. Ring 0 = Move (pink), 1 = Exercise
 *  (lime), 2 = Running (sky).
 *
 *  Move is squared to skew the distribution toward low/mid values — a
 *  uniform 0.3–1.0 made almost every day's pink ring look nearly closed.
 *  Nothing ever reaches 1.0 (both formulas cap at ~0.95), matching the
 *  "no ring is ever fully completed" rule.
 */
/** Monday of the week the dashboard's week pills show at offset 0 (the Figma "29 Jun - 5 Jul" week). */
export const BASE_WEEK_START = new Date(YEAR, 5, 29);

/** First day of the week `offset` weeks from the base week. */
export function weekStart(offset: number) {
  const start = new Date(BASE_WEEK_START);
  start.setDate(start.getDate() + offset * 7);
  return start;
}

/** `6月29日 - 7月5日`：一周的标签。同一个月里的一周月份只写一次（`7月6日 - 12日`），和英文的写法一致，免得胶囊太宽。 */
export function weekLabel(offset: number) {
  const start = weekStart(offset);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  if (start.getMonth() === end.getMonth()) return `${MONTHS[start.getMonth()]}${start.getDate()}日 - ${end.getDate()}日`;
  return `${MONTHS[start.getMonth()]}${start.getDate()}日 - ${MONTHS[end.getMonth()]}${end.getDate()}日`;
}

export function ringPct(month: number, day: number, ring: number) {
  const h = hash(month * 1000 + day * 10 + ring);
  if (ring === 0) return 0.18 + h * h * 0.77;
  return 0.3 + h * 0.66;
}

/** 分钟数写成 `1小时20分` / `45分钟`。 */
function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}小时${m}分` : `${m}分钟`;
}

export interface DayActivity {
  move: { pct: number; value: string };
  exercise: { pct: number; value: string };
  running: { pct: number; value: string };
}

/** Mocked-but-deterministic stats for one day, derived from the same ring
 *  fractions the calendar's mini rings draw. */
export function dayActivity(month: number, day: number): DayActivity {
  const movePct = ringPct(month, day, 0);
  const exercisePct = ringPct(month, day, 1);
  const runningPct = ringPct(month, day, 2);
  return {
    move: { pct: movePct, value: `${formatNumber(Math.round(500 + movePct * 1500))} 千卡` },
    exercise: { pct: exercisePct, value: formatDuration(Math.round(20 + exercisePct * 130)) },
    running: { pct: runningPct, value: `${(1 + runningPct * 5.5).toFixed(1)} 公里` },
  };
}

export interface SelectedDay {
  month: number;
  day: number;
}
