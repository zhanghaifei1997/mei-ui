<script lang="ts">
/**
 * Ported from BoardUI `components/base/date-picker/shared.tsx` (`MonthPanel`, MIT).
 * Internal: one month of a calendar — the title with its 16px chevrons over the
 * day grid. Works inside either a MeiDateRangePicker / MeiDateRangeCalendar
 * (Reka's RangeCalendar) or a MeiDatePicker / MeiDateCalendar (Reka's
 * Calendar); exactly one of those contexts is present.
 *
 *   <MeiMonthPanel :offset="0" show-prev show-next />
 *   <MeiMonthPanel :offset="1" show-next />
 */
export interface MonthPanelProps {
  /** Which visible month: 0 is the left/first one. */
  offset: number;
  showPrev?: boolean;
  showNext?: boolean;
  /** Skip the panel's own card chrome (width, bg, padding, shadow) so it can
   *  be embedded directly inside a caller-styled container instead. */
  bare?: boolean;
  /** Skip the title + prev/next row entirely — used when a caller already
   *  renders its own month title and only needs the day grid underneath. */
  hideHeader?: boolean;
  /** Mark today with a dot under its date (the standalone calendars do). */
  showToday?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarGridRow,
  CalendarHeadCell,
  CalendarNext,
  CalendarPrev,
  RangeCalendarCell,
  RangeCalendarCellTrigger,
  RangeCalendarGrid,
  RangeCalendarGridBody,
  RangeCalendarGridHead,
  RangeCalendarGridRow,
  RangeCalendarHeadCell,
  RangeCalendarNext,
  RangeCalendarPrev,
  injectCalendarRootContext,
  injectRangeCalendarRootContext,
} from 'reka-ui';
import { getLocalTimeZone } from '@internationalized/date';
import { cx } from '@/utils/cx';
import MeiDayCell from './mei-day-cell.vue';
import { ChevronLeft16, ChevronRight16 } from './chevrons16';
import { dayCellTriggerClassName, monthNavClassName, usesLatinWeekdays } from './date-picker-styles';

defineOptions({ name: 'MeiMonthPanel' });

const props = withDefaults(defineProps<MonthPanelProps>(), { showPrev: false, showNext: false, bare: false, hideHeader: false, showToday: false });

// Works inside either a RangeCalendar or a plain Calendar; both expose the same
// grid, weekday and locale state. Each has its own set of grid parts.
const rangeState = injectRangeCalendarRootContext(null);
const singleState = injectCalendarRootContext(null);
if (!rangeState && !singleState) {
  throw new Error('MeiMonthPanel must be inside a MeiDateCalendar, MeiDateRangeCalendar, MeiDatePicker or MeiDateRangePicker');
}
const calendar = (rangeState ?? singleState)!;
const isRange = rangeState !== null;

const Parts = isRange
  ? {
      Grid: RangeCalendarGrid,
      GridHead: RangeCalendarGridHead,
      GridRow: RangeCalendarGridRow,
      HeadCell: RangeCalendarHeadCell,
      GridBody: RangeCalendarGridBody,
      Cell: RangeCalendarCell,
      Prev: RangeCalendarPrev,
      Next: RangeCalendarNext,
    }
  : {
      Grid: CalendarGrid,
      GridHead: CalendarGridHead,
      GridRow: CalendarGridRow,
      HeadCell: CalendarHeadCell,
      GridBody: CalendarGridBody,
      Cell: CalendarCell,
      Prev: CalendarPrev,
      Next: CalendarNext,
    };

const month = computed(() => calendar.grid.value[props.offset]);
const panelDate = computed(() => calendar.placeholder.value.add({ months: props.offset }));
const title = computed(() =>
  new Intl.DateTimeFormat(calendar.locale.value, { month: 'long', year: 'numeric' }).format(panelDate.value.toDate(getLocalTimeZone())),
);
const latinWeekdays = computed(() => usesLatinWeekdays(calendar.locale.value));
// What the cell triggers need as `month`: the grid's first day of this month
const monthValue = computed(() => month.value?.value ?? panelDate.value);
</script>

<template>
  <div :class="cx(props.bare ? 'w-[296px] shrink-0' : 'w-[326px] shrink-0 rounded-2xl bg-background-primary-default p-[15px] shadow-xs')">
    <div class="flex flex-col gap-5">
      <div v-if="!props.hideHeader" class="flex items-center justify-between">
        <component :is="Parts.Prev" v-if="props.showPrev" :class="monthNavClassName" aria-label="上个月">
          <ChevronLeft16 />
        </component>
        <span v-else class="size-4" aria-hidden="true" />
        <span class="flex-1 text-center text-body-medium text-text-primary">{{ title }}</span>
        <component :is="Parts.Next" v-if="props.showNext" :class="monthNavClassName" aria-label="下个月">
          <ChevronRight16 />
        </component>
        <span v-else class="size-4" aria-hidden="true" />
      </div>

      <component :is="Parts.Grid" class="-m-3 self-start border-separate outline-none" :style="{ borderSpacing: '12px 12px' }">
        <component :is="Parts.GridHead">
          <component :is="Parts.GridRow">
            <component
              :is="Parts.HeadCell"
              v-for="(day, index) in calendar.weekDays.value"
              :key="index"
              class="size-6 pb-0 text-center text-body-medium text-text-secondary"
            >
              {{ latinWeekdays ? day.slice(0, 2) : day }}
            </component>
          </component>
        </component>
        <component :is="Parts.GridBody">
          <component :is="Parts.GridRow" v-for="(week, weekIndex) in month?.rows ?? []" :key="weekIndex">
            <component :is="Parts.Cell" v-for="date in week" :key="date.toString()" :date="date" class="p-0 outline-none">
              <RangeCalendarCellTrigger v-if="isRange" :day="date" :month="monthValue" :class="dayCellTriggerClassName" v-slot="cell">
                <MeiDayCell
                  :date="date"
                  :locale="calendar.locale.value"
                  :day-value="cell.dayValue"
                  :disabled="cell.disabled"
                  :selected="cell.selected"
                  :today="cell.today"
                  :unavailable="cell.unavailable"
                  :selection-start="cell.selectionStart"
                  :selection-end="cell.selectionEnd"
                  :is-range="true"
                  :show-today="props.showToday"
                />
              </RangeCalendarCellTrigger>
              <CalendarCellTrigger v-else :day="date" :month="monthValue" :class="dayCellTriggerClassName" v-slot="cell">
                <MeiDayCell
                  :date="date"
                  :locale="calendar.locale.value"
                  :day-value="cell.dayValue"
                  :disabled="cell.disabled"
                  :selected="cell.selected"
                  :today="cell.today"
                  :unavailable="cell.unavailable"
                  :is-range="false"
                  :show-today="props.showToday"
                />
              </CalendarCellTrigger>
            </component>
          </component>
        </component>
      </component>
    </div>
  </div>
</template>
