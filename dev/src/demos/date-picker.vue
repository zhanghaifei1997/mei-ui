<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import { CalendarDate, MeiDatePicker, MeiDateRangePicker, MeiMeetingScheduler, today, getLocalTimeZone, type DateRangeValue } from '@mei/ui';

const date = shallowRef<CalendarDate | null>(new CalendarDate(2025, 6, 18));
const range = shallowRef<{ start: CalendarDate; end: CalendarDate } | null>({
  start: new CalendarDate(2025, 6, 10),
  end: new CalendarDate(2025, 6, 18),
});
const empty = shallowRef<CalendarDate | null>(null);
const emptyRange = shallowRef<{ start: CalendarDate; end: CalendarDate } | null>(null);
const slot = shallowRef<{ date: CalendarDate; time: string | null } | null>({ date: today(getLocalTimeZone()), time: null });
const meeting = {
  title: '30 分钟产品演示',
  description: '过一遍你的使用场景，看看我们怎么配合 🥳',
  durationMinutes: 30,
  language: '中文',
  conferencing: '腾讯会议',
};

// 受控和非受控：受控的值由这里持有；非受控的只在 change 时通知
const controlled = shallowRef<CalendarDate | null>(new CalendarDate(2026, 3, 4));
const uncontrolledNote = ref('（还没变）');
const uncontrolledChanged = (value: DateRangeValue | null) => {
  uncontrolledNote.value = value ? `${value.start.toString()} → ${value.end.toString()}` : '（清空）';
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">单日选择</h2>
      <div class="flex min-h-[420px] flex-wrap items-start justify-end gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-end gap-3">
          <MeiDatePicker v-model="date" default-open aria-label="配送日期" />
          <span class="text-caption-1-medium text-text-tertiary">值：{{ date?.toString() ?? '（无）' }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">日期范围</h2>
      <div class="flex min-h-[460px] flex-wrap items-start justify-end gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-end gap-3">
          <MeiDateRangePicker v-model="range" default-open aria-label="入住日期" />
          <span class="text-caption-1-medium text-text-tertiary">{{ range?.start.toString() }} → {{ range?.end.toString() }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">触发器</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDatePicker v-model="empty" aria-label="配送日期" />
        <MeiDateRangePicker v-model="emptyRange" aria-label="入住日期" />
        <MeiDateRangePicker v-model="emptyRange" aria-label="入住日期" placeholder="选择日期" />
        <MeiDatePicker v-model="date" aria-label="配送日期" is-disabled />
        <MeiDateRangePicker v-model="range" aria-label="入住日期" is-disabled />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">快速选择</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        范围选择器左侧的预设——今天、昨天、过去 7 天、本月、上个月、今年、去年、全部时间——每次打开弹层时用
        <code class="font-mono">@internationalized/date</code> 重新算。点预设只改「待定」的范围，点「应用」才提交；「取消」放弃。
      </p>
      <div class="flex min-h-[460px] flex-wrap items-start justify-end gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-end gap-3">
          <MeiDateRangePicker v-model="emptyRange" default-open aria-label="报告周期" placeholder="选择日期" />
          <span class="text-caption-1-medium text-text-tertiary">已提交：{{ emptyRange ? `${emptyRange.start} → ${emptyRange.end}` : '（无）' }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控和非受控值</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        绑 <code class="font-mono">v-model</code> 就是受控：值由宿主持有，宿主随时能改写它。只给 <code class="font-mono">default-value</code> 是非受控：选择器自己记，只在<!-- check-copy:ignore -->
        <code class="font-mono">change</code> 时通知。
      </p>
      <div class="flex min-h-[300px] flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-24">
        <div class="flex flex-col items-start gap-3">
          <MeiDatePicker v-model="controlled" default-open aria-label="截止日期" />
          <span class="text-caption-1-medium text-text-tertiary">受控：{{ controlled?.toString() ?? '（无）' }}</span>
          <button type="button" class="text-caption-1-medium text-accent-600 hover:underline" @click="controlled = null">宿主清空</button>
        </div>
        <div class="flex flex-col items-start gap-3">
          <MeiDateRangePicker
            aria-label="报告周期"
            :default-value="{ start: new CalendarDate(2026, 1, 1), end: new CalendarDate(2026, 1, 31) }"
            @change="uncontrolledChanged"
          />
          <span class="max-w-[260px] text-caption-1-medium text-text-tertiary">非受控：起始 2026-01-01 → 2026-01-31 · 最近变更：{{ uncontrolledNote }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">会议预约</h2>
      <div class="flex min-h-[500px] flex-wrap items-start justify-end gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-end gap-3">
          <MeiMeetingScheduler v-model="slot" default-open aria-label="预约会议" timezone="中国标准时间" :meeting="meeting" />
          <span class="text-caption-1-medium text-text-tertiary">值：{{ slot?.date.toString() }} {{ slot?.time ?? '（未选时间）' }}</span>
        </div>
      </div>
    </section>
  </div>
</template>
