<script setup lang="ts">
import { computed, ref } from 'vue';
import { MeiActivityRingsCard, MeiMostActiveDaysCard, calendarDate, formatInteger, useFormat, type ActiveDay, type ActivityRing } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 MostActiveDaysCard，未使用其源码。示例数据为本演示自拟（固定波形，不随机）。
const format = useFormat();
const wave = (seed: number) => Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
const days: ActiveDay[] = [];
const start = new Date(2026, 2, 1);
// 一直到七月底；「今天」（7 月 10 日）之后的日子在日历里等待，淡显
const end = new Date(2026, 6, 31);
for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
  const seed = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const weekend = date.getDay() === 0 || date.getDay() === 6 ? 1.25 : 0.85;
  const rings = [0.35 + wave(seed) * 0.65, wave(seed + 100) * 0.9, wave(seed + 200) * 0.6 * weekend];
  days.push({ date: new Date(date), rings, value: Math.round(2000 + rings[2]! * 12000 + wave(seed + 300) * 3000) });
}

const selected = ref<Date | null>(new Date(2026, 6, 10));
const selectedDay = computed(() => days.find((day) => calendarDate(day.date).getTime() === selected.value?.getTime()));
const rings = computed<ActivityRing[]>(() => {
  const progress = selectedDay.value?.rings ?? [0, 0, 0];
  return [
    { label: '移动', value: Math.round(progress[0]! * 1600), goal: 1600, color: 'chart-3', format: (value) => `${formatInteger(value)} 千卡` },
    { label: '锻炼', value: Math.round(progress[1]! * 120), goal: 120, color: 'chart-2', format: (value) => `${value} 分钟` },
    { label: '跑步', value: Math.round(progress[2]! * 10 * 10) / 10, goal: 10, color: 'chart-4', format: (value) => `${value.toFixed(1)} 公里` },
  ];
});
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">和活动环配对</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">左边是逐月滚动的日历，每天一个迷你活动环；标题里的月份胶囊跟着滚动走，也能前后翻月。点某一天，右边的大环换成那一天的。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[400px]">
          <MeiMostActiveDaysCard v-model:date="selected" :days="days" :today="new Date(2026, 6, 10)" title="最活跃的日子" />
        </div>
        <div class="w-full max-w-[400px]">
          <MeiActivityRingsCard :title="selectedDay ? `${format.date(selectedDay.date)}的活动` : '选一天'" :rings="rings" />
        </div>
      </div>
    </section>
  </div>
</template>
