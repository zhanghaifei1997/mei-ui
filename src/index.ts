// MeiUI 公共入口。按上游目录分层导出：根 → 行为层 → foundations → base → blocks → charts → templates。

export { default as MeiUIRoot } from '@/mei-ui-root.vue';
export type { UI_ROOT_Props } from '@/mei-ui-root.vue';

export * from '@/aria';
export * from '@/icons';
export * from '@/hooks';
export * from '@/foundations';
export * from '@/base';
export * from '@/blocks';
export * from '@/charts';
export * from '@/templates';

// 日期与时间的值类型：Date Picker / Calendar / Time Field 的 v-model 用的就是它们。
// 经 MeiUI 转出，使用方不必自己依赖 @internationalized/date。
export {
  CalendarDate,
  CalendarDateTime,
  DateFormatter,
  Time,
  ZonedDateTime,
  endOfMonth,
  endOfWeek,
  endOfYear,
  getDayOfWeek,
  getLocalTimeZone,
  isEqualDay,
  isSameDay,
  isSameMonth,
  isToday,
  isWeekend,
  parseDate,
  parseDateTime,
  parseTime,
  startOfMonth,
  startOfWeek,
  startOfYear,
  toCalendarDate,
  toCalendarDateTime,
  today,
} from '@internationalized/date';
export type { DateDuration, DateValue, TimeDuration } from '@internationalized/date';
