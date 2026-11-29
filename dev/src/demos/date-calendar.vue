<script setup lang="ts">
import { shallowRef } from 'vue';
import {
  CalendarDate,
  MeiDateCalendar,
  MeiDateRangeCalendar,
  isWeekend,
  useLocale,
  type DateValue,
} from '@mei/ui';

const date = shallowRef<CalendarDate | null>(new CalendarDate(2025, 6, 18));
const range = shallowRef<{ start: CalendarDate; end: CalendarDate } | null>({
  start: new CalendarDate(2025, 6, 10),
  end: new CalendarDate(2025, 6, 18),
});
const oneMonth = shallowRef<{ start: CalendarDate; end: CalendarDate } | null>({
  start: new CalendarDate(2025, 7, 2),
  end: new CalendarDate(2025, 7, 9),
});

// 周末不可选
const locale = useLocale();
const weekendsOnly = (value: DateValue) => isWeekend(value, locale.value);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">单日</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-center gap-3">
          <MeiDateCalendar v-model="date" aria-label="配送日期" />
          <span class="text-caption-1-medium text-text-tertiary">选中：{{ date?.toString() ?? '（无）' }}</span>
        </div>
        <MeiDateCalendar aria-label="不显示今天" :default-value="new CalendarDate(2025, 6, 4)" :show-today="false" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">范围</h2>
      <div class="flex min-h-52 flex-col flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-center gap-3">
          <MeiDateRangeCalendar v-model="range" aria-label="入住日期" />
          <span class="text-caption-1-medium text-text-tertiary">{{ range?.start.toString() }} → {{ range?.end.toString() }}</span>
        </div>
        <MeiDateRangeCalendar v-model="oneMonth" aria-label="项目周期" :visible-months="1" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">限制与不可用</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDateCalendar
          aria-label="已预订的日期"
          :default-value="new CalendarDate(2025, 6, 12)"
          :min-value="new CalendarDate(2025, 6, 1)"
          :max-value="new CalendarDate(2025, 6, 30)"
          :is-date-unavailable="weekendsOnly"
        />
        <MeiDateCalendar aria-label="只读" :default-value="new CalendarDate(2025, 6, 12)" is-read-only />
        <MeiDateCalendar aria-label="禁用" :default-value="new CalendarDate(2025, 6, 12)" is-disabled />
      </div>
    </section>

  </div>
</template>
