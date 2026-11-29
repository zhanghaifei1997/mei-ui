/* Calendar：月视图日历（原创实现，对标 BoardUI Pro 的 Calendar）。 */
export { default as MeiCalendar } from './mei-calendar.vue';
export type { CalendarLabels, CalendarProps } from './mei-calendar.vue';
export type { CalendarEventDetailProps } from './mei-calendar-event-detail.vue';
export {
  addDays,
  addMonths,
  calendarDate,
  calendarDayKey,
  calendarGrid,
  calendarMonth,
  calendarWeekdays,
  eventDays,
  eventEnd,
  eventStart,
  formatCalendarDay,
  formatCalendarMonth,
  formatCalendarSpan,
  formatCalendarTime,
  isCalendarDate,
  sameDay,
  startOfDay,
  startOfMonth,
} from './calendar-model';
export type {
  CalendarAttendee,
  CalendarDay,
  CalendarEvent,
  CalendarGridOptions,
  CalendarInboxItem,
  CalendarTone,
} from './calendar-model';
