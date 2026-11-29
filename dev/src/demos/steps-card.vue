<script setup lang="ts">
import { ref } from 'vue';
import { MeiStepsChartCard } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 StepsCard，未使用其源码。
const range = ref('0629');
const hovered = ref<number | null>(-1);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">一周的步数</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">按周步进的切换器（到头就不能再走），标题是一周总步数，虚线是每天的目标。指到哪天，那天的轨道出现描边。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiStepsChartCard v-model:range="range" @hover="(index) => (hovered = index)" /></div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">周 {{ range }} · 悬停第 {{ hovered === null ? '（无）' : hovered }} 天</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiStepsChartCard title="距离" :goal="12" goal-label="每日目标" color="chart-7" range="本周" :data="[{ label: '周一', value: 6.2 }, { label: '周二', value: 14.8 }, { label: '周三', value: 3.4 }, { label: '周四', value: 9.6 }, { label: '周五', value: 11.2 }, { label: '周六', value: 2.1 }, { label: '周日', value: 8.4 }]" :format="(n) => `${n.toFixed(1)} 公里`" caption="步行公里数" /></div>
      </div>
    </section>
  </div>
</template>
