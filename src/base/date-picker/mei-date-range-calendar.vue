<script lang="ts">
/**
 * Ported from BoardUI `components/base/date-picker/date-calendar.tsx` (`DateRangeCalendar`, MIT).
 * A start and an end day on the page: a stay, a reporting period.
 *
 *   <MeiDateRangeCalendar v-model="range" aria-label="Stay" />
 *   <MeiDateRangeCalendar v-model="range" :visible-months="1" />
 *
 * Date Picker's month panel, with the range band that bridges the gaps
 * between the selected days. One month, or two side by side (the default);
 * they wrap when the space is narrow. `v-model` is `{ start, end }` as
 * `CalendarDate`s from @internationalized/date, or `null`.
 */
export interface DateRangeValue {
  start: DateValue;
  end: DateValue;
}

export interface DateRangeCalendarProps {
  /** Controlled `{ start, end }` (`v-model`). */
  modelValue?: DateRangeValue | null;
  /** React Aria spelling of the controlled value. */
  value?: DateRangeValue | null;
  defaultValue?: DateRangeValue;
  /** One month, or two side by side (default). */
  visibleMonths?: 1 | 2;
  /** Mark today with a dot. Default true. */
  showToday?: boolean;
  minValue?: DateValue;
  maxValue?: DateValue;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isDateUnavailable?: (date: DateValue) => boolean;
  isDateDisabled?: (date: DateValue) => boolean;
  locale?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { RangeCalendarRoot } from 'reka-ui';
import type { DateValue } from '@internationalized/date';
import { useLocale } from '@/foundations/direction/direction';
import { cx } from '@/utils/cx';
import MeiMonthPanel from './mei-month-panel.vue';
import { usesLatinWeekdays } from './date-picker-styles';

defineOptions({ name: 'MeiDateRangeCalendar', inheritAttrs: false });

const props = withDefaults(defineProps<DateRangeCalendarProps>(), {
  modelValue: undefined,
  value: undefined,
  visibleMonths: 2,
  showToday: true,
  isDisabled: false,
  isReadOnly: false,
});
const emit = defineEmits<{
  'update:modelValue': [value: DateRangeValue | null];
  change: [value: DateRangeValue | null];
}>();
const attrs = useAttrs();

const contextLocale = useLocale();
const locale = computed(() => props.locale ?? contextLocale.value);
const weekdayFormat = computed(() => (usesLatinWeekdays(locale.value) ? 'short' : 'narrow'));
const current = computed(() => (props.modelValue !== undefined ? props.modelValue : props.value));

const onUpdate = (value: { start?: DateValue; end?: DateValue } | undefined) => {
  // A range is complete only once both days are picked
  const next = value?.start && value.end ? { start: value.start, end: value.end } : null;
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
  <RangeCalendarRoot
    v-bind="restAttrs"
    :model-value="current"
    :default-value="props.defaultValue"
    :number-of-months="props.visibleMonths"
    paged-navigation
    :min-value="props.minValue"
    :max-value="props.maxValue"
    :disabled="props.isDisabled"
    :readonly="props.isReadOnly"
    :is-date-unavailable="props.isDateUnavailable"
    :is-date-disabled="props.isDateDisabled"
    :locale="locale"
    :weekday-format="weekdayFormat"
    :calendar-label="(attrs['aria-label'] as string | undefined) ?? '日期范围'"
    :class="classes"
    @update:model-value="onUpdate"
  >
    <div class="flex flex-wrap justify-center gap-2">
      <!-- Two deliberate departures from the raw Figma frame: only the outer
           chevrons are wired up (prev on month 1, next on month 2) — a dual-month
           calendar has one navigation state — and the inner slots stay spacers. -->
      <template v-if="props.visibleMonths === 2">
        <MeiMonthPanel :offset="0" show-prev :show-today="props.showToday" />
        <MeiMonthPanel :offset="1" show-next :show-today="props.showToday" />
      </template>
      <MeiMonthPanel v-else :offset="0" show-prev show-next :show-today="props.showToday" />
    </div>
  </RangeCalendarRoot>
</template>
