<script lang="ts">
/**
 * Ported from BoardUI `components/base/date-picker/date-calendar.tsx` (`DateCalendar`, MIT).
 *
 * Date calendar — a month on the page rather than in a popover: pick a day
 * for a booking, a deadline.
 *
 *   <MeiDateCalendar v-model="date" aria-label="Delivery date" />
 *
 * Date Picker's month panel, as is: the card, the 16px month chevrons, the
 * 32px day cells 12px apart with the selected day's accent pill. Today carries
 * a small accent dot, and days ruled out by `isDateUnavailable` are struck
 * through.
 *
 * Arrows move by day, Page Up and Page Down by month (with Shift, by year),
 * Home and End go to the month's first and last day, and Enter picks.
 * `minValue` and `maxValue` fade the days outside them. `v-model` is a
 * `CalendarDate` from @internationalized/date, or `null` while nothing is picked.
 */
export interface DateCalendarProps {
  /** Controlled value (`v-model`). */
  modelValue?: DateValue | null;
  /** React Aria spelling of the controlled value. */
  value?: DateValue | null;
  defaultValue?: DateValue;
  minValue?: DateValue;
  maxValue?: DateValue;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isDateUnavailable?: (date: DateValue) => boolean;
  isDateDisabled?: (date: DateValue) => boolean;
  /** Mark today with a dot. Default true. */
  showToday?: boolean;
  locale?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { CalendarRoot } from 'reka-ui';
import type { DateValue } from '@internationalized/date';
import { useLocale } from '@/foundations/direction/direction';
import { cx } from '@/utils/cx';
import MeiMonthPanel from './mei-month-panel.vue';
import { usesLatinWeekdays } from './date-picker-styles';

defineOptions({ name: 'MeiDateCalendar', inheritAttrs: false });

const props = withDefaults(defineProps<DateCalendarProps>(), { modelValue: undefined, value: undefined, isDisabled: false, isReadOnly: false, showToday: true });
const emit = defineEmits<{
  'update:modelValue': [value: DateValue | null];
  change: [value: DateValue | null];
}>();
const attrs = useAttrs();

const contextLocale = useLocale();
const locale = computed(() => props.locale ?? contextLocale.value);
const weekdayFormat = computed(() => (usesLatinWeekdays(locale.value) ? 'short' : 'narrow'));
// Reka is controlled only when the consumer is; `null` is a deliberate "nothing picked"
const current = computed(() => (props.modelValue !== undefined ? props.modelValue : props.value));

const onUpdate = (value: DateValue | undefined) => {
  const next = value ?? null;
  emit('update:modelValue', next);
  emit('change', next);
};

const classes = computed(() => cx('inline-flex outline-none', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <CalendarRoot
    v-bind="restAttrs"
    :model-value="current"
    :default-value="props.defaultValue"
    :min-value="props.minValue"
    :max-value="props.maxValue"
    :disabled="props.isDisabled"
    :readonly="props.isReadOnly"
    :is-date-unavailable="props.isDateUnavailable"
    :is-date-disabled="props.isDateDisabled"
    :locale="locale"
    :weekday-format="weekdayFormat"
    :calendar-label="(attrs['aria-label'] as string | undefined) ?? '日期'"
    :class="classes"
    @update:model-value="onUpdate"
  >
    <MeiMonthPanel :offset="0" show-prev show-next :show-today="props.showToday" />
  </CalendarRoot>
</template>
