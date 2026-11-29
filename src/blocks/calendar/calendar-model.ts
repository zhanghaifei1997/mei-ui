/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The month behind a calendar: which days the grid shows, which events fall
 * on each of them, and how their times and the month's name read.
 */
import { DEFAULT_LOCALE, formatDate } from '@/foundations/format';

export type CalendarTone = 'lime' | 'green' | 'blue' | 'violet' | 'pink' | 'orange';

export interface CalendarAttendee {
  name: string;
  /** A photo; the initials stand in without one. */
  src?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  /**
   * When it starts: a Date, or a string `new Date` reads. A date alone
   * ("2026-08-20") is that day in local time; a date and time without a zone
   * ("2026-08-20T09:30") is local too.
   */
  start: Date | string;
  /** When it ends; a different day keeps the pill on each day in between. Default the start. */
  end?: Date | string;
  /** Listed first and shown without a time. */
  allDay?: boolean;
  tone?: CalendarTone;
  location?: string;
  notes?: string;
  attendees?: CalendarAttendee[];
  /** The code a meeting is joined with. */
  meetingCode?: string;
  /** Where "加入" goes. */
  href?: string;
}

/** One entry of the inbox feed, or of the notifications behind the bell. */
export interface CalendarInboxItem {
  id: string;
  title: string;
  description?: string;
  /** Already written out, e.g. "09:30". */
  time?: string;
  unread?: boolean;
  /** The event it is about, if any: choosing the item opens that event. */
  eventId?: string;
}

export interface CalendarDay {
  /** The day as `YYYY-MM-DD`. */
  key: string;
  date: Date;
  dayOfMonth: number;
  inMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
  events: CalendarEvent[];
}

export interface CalendarGridOptions {
  /** 0 Sunday (default) to 6 Saturday. */
  weekStartsOn?: number;
  /** What counts as today. Default the real date. */
  today?: Date;
  /** Always six rows, so the grid keeps its height from month to month. */
  fixedWeeks?: boolean;
}

/* ------------------------------------------------------------ dates */

const DATE_ONLY = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/;

/** The Date a prop stands for. A bare date is read as local, not as UTC midnight. */
export function calendarDate(value: Date | string): Date {
  if (value instanceof Date) return new Date(value.getTime());
  const bare = value.trim().match(DATE_ONLY);
  if (bare) return new Date(Number(bare[1]), Number(bare[2]) - 1, Number(bare[3] ?? 1));
  return new Date(value);
}

export const isCalendarDate = (value: unknown): value is Date => value instanceof Date && !Number.isNaN(value.getTime());

export function calendarDayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export const startOfDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);

export function addDays(date: Date, count: number): Date {
  const next = startOfDay(date);
  next.setDate(next.getDate() + count);
  return next;
}

export function addMonths(date: Date, count: number): Date {
  const next = startOfMonth(date);
  next.setMonth(next.getMonth() + count);
  return next;
}

/** The same calendar day. */
export const sameDay = (a: Date, b: Date): boolean => calendarDayKey(a) === calendarDayKey(b);

/** An event's first moment; a date that cannot be read falls back to today. */
export const eventStart = (event: CalendarEvent): Date => {
  const date = calendarDate(event.start);
  return isCalendarDate(date) ? date : new Date();
};

/** An event's last moment, never before its first. */
export const eventEnd = (event: CalendarEvent): Date => {
  const start = eventStart(event);
  if (event.end === undefined) return start;
  const end = calendarDate(event.end);
  if (!isCalendarDate(end)) return start;
  return end < start ? start : end;
};

/** The days an event covers, as keys from its first to its last. */
export function eventDays(event: CalendarEvent): string[] {
  const keys: string[] = [];
  const last = startOfDay(eventEnd(event));
  for (let day = startOfDay(eventStart(event)); day <= last && keys.length < 366; day = addDays(day, 1)) keys.push(calendarDayKey(day));
  return keys;
}

/* ------------------------------------------------------------- the grid */

/**
 * The days one month's grid shows: whole weeks from the first `weekStartsOn`
 * on or before the month begins to the last one on or after it ends — five or
 * six rows, or always six with `fixedWeeks`.
 */
export function calendarGrid(month: Date, options: CalendarGridOptions = {}): CalendarDay[] {
  const weekStartsOn = ((Math.trunc(options.weekStartsOn ?? 0) % 7) + 7) % 7;
  const today = options.today ? startOfDay(calendarDate(options.today)) : startOfDay(new Date());
  const first = startOfMonth(month);
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const rows = options.fixedWeeks ? 6 : Math.ceil((lead + daysInMonth) / 7);
  const start = addDays(first, -lead);
  return Array.from({ length: rows * 7 }, (_, index) => {
    const date = addDays(start, index);
    const weekday = date.getDay();
    return {
      key: calendarDayKey(date),
      date,
      dayOfMonth: date.getDate(),
      inMonth: date.getMonth() === first.getMonth(),
      isToday: sameDay(date, today),
      isWeekend: weekday === 0 || weekday === 6,
      events: [],
    };
  });
}

/** `calendarGrid` with each event filed under the days it covers, earliest first and all-day before the rest. */
export function calendarMonth(month: Date, events: CalendarEvent[], options: CalendarGridOptions = {}): CalendarDay[] {
  const days = calendarGrid(month, options);
  const byKey = new Map(days.map((day) => [day.key, day]));
  const starts = new Map<CalendarEvent, number>();
  for (const event of events) {
    // Read each start once; an event that cannot be placed is left out
    if (!(event.start instanceof Date) && typeof event.start !== 'string') continue;
    const start = eventStart(event);
    starts.set(event, start.getTime());
    for (const key of eventDays(event)) byKey.get(key)?.events.push(event);
  }
  for (const day of days) {
    day.events.sort((a, b) => {
      if (Boolean(a.allDay) !== Boolean(b.allDay)) return a.allDay ? -1 : 1;
      return (starts.get(a) ?? 0) - (starts.get(b) ?? 0) || a.title.localeCompare(b.title);
    });
  }
  return days;
}

/* ------------------------------------------------------------ wording */

/**
 * "14:05", through the format module. A 12-hour clock — `hour12` set — is
 * the one shape that module does not offer, so that case goes to `Intl`
 * itself, with the same locale.
 */
export function formatCalendarTime(date: Date, locale?: string, hour12?: boolean): string {
  if (hour12 === undefined) return formatDate(date, { locale, style: 'time' });
  try {
    return new Intl.DateTimeFormat(locale ?? DEFAULT_LOCALE, { hour: '2-digit', minute: '2-digit', hour12 }).format(date);
  } catch {
    return formatDate(date, { locale, style: 'time' });
  }
}

/** The month's name with its year: "2026年8月". Asks `Intl` directly: the format module has no style for a year with a month. */
export function formatCalendarMonth(date: Date, locale?: string): string {
  try {
    return new Intl.DateTimeFormat(locale ?? DEFAULT_LOCALE, { year: 'numeric', month: 'long' }).format(startOfMonth(date));
  } catch {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }
}

/** The weekday names in grid order, starting at `weekStartsOn`: "周日", "周一", … Asks `Intl` directly: the format module has no weekday style. */
export function calendarWeekdays(weekStartsOn = 0, locale?: string, style: 'short' | 'narrow' | 'long' = 'short'): string[] {
  const offset = ((Math.trunc(weekStartsOn) % 7) + 7) % 7;
  // 2026-08-02 is a Sunday: one date per weekday, in order
  const sunday = new Date(2026, 7, 2);
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(sunday, (index + offset) % 7);
    try {
      return new Intl.DateTimeFormat(locale ?? DEFAULT_LOCALE, { weekday: style }).format(date);
    } catch {
      return String(date.getDay());
    }
  });
}

/** A day written out in full: "2026年8月20日星期四". */
export function formatCalendarDay(date: Date, locale?: string): string {
  try {
    return new Intl.DateTimeFormat(locale ?? DEFAULT_LOCALE, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' }).format(date);
  } catch {
    return calendarDayKey(date);
  }
}

/** A span of time, or a single time; all-day events are left to the caller. */
export function formatCalendarSpan(start: Date, end: Date, locale?: string, hour12?: boolean): string {
  const from = formatCalendarTime(start, locale, hour12);
  if (start.getTime() === end.getTime()) return from;
  const to = sameDay(start, end) ? formatCalendarTime(end, locale, hour12) : `${formatCalendarDay(end, locale)} ${formatCalendarTime(end, locale, hour12)}`;
  return `${from} – ${to}`;
}
