<script setup lang="ts">
import { ref } from 'vue';
import { MeiActivityRingsCard, formatDuration, formatDate, formatInteger, type ActivityRing } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 ActivityRingsCard，未使用其源码。
const rings: ActivityRing[] = [
  { label: '移动', value: 1386, goal: 1600, color: 'chart-3', format: (value) => `${formatInteger(value)} 千卡` },
  { label: '锻炼', value: 96, goal: 120, color: 'chart-2', format: formatDuration },
  { label: '站立', value: 9, goal: 12, color: 'chart-4' },
];
const focus = ref<number | null>(null);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">三个目标环</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">第一个环在最外，都从十二点顺时针画，到目标为止。悬停图块或环，聚焦那一个，其余变淡。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[480px]">
          <MeiActivityRingsCard v-model:focus="focus" title="活动" :rings="rings" />
        </div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">聚焦第 {{ focus === null ? '（无）' : focus }} 个环</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[480px]"><MeiActivityRingsCard :title="formatDate(new Date(2026, 6, 10))" :rings="rings" :tiles="false" /></div>
        <div class="w-full max-w-[480px]"><MeiActivityRingsCard title="两个环" :rings="rings.slice(0, 2)" /></div>
      </div>
    </section>
  </div>
</template>
