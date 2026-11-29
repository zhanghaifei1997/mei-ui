<script setup lang="ts">
import { computed, ref } from 'vue';
import { MeiComboChartCard, useFormat, type ComboChartRange } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 ComboChartCard，未使用其源码。
const format = useFormat();
const rate = (sessions: number) => Math.round((2 + (sessions / 10500) * 3.3) * 10) / 10;
const ranges: ComboChartRange[] = [
  { id: 'year', label: '今年', delta: 0.094, data: [3840, 4210, 5630, 5480, 6920, 7710, 7460, 8150, 8690, 8020, 9340, 9960].map((sessions, index) => ({ label: `${index + 1}月`, sessions, rate: rate(sessions) })) },
  { id: 'prev', label: '去年', delta: -0.028, data: [3210, 3560, 4870, 4520, 5790, 6240, 5960, 6680, 7130, 6520, 7740, 8310].map((sessions, index) => ({ label: `${index + 1}月`, sessions, rate: rate(sessions) })) },
];
const range = ref('year');
const rangeLabel = computed(() => ranges.find((entry) => entry.id === range.value)?.label ?? '');
const hovered = ref<number | null>(-1);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">柱 + 线，两条轴</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">左轴数会话（圆头柱），右轴读转化率（折线）。指到哪个月，那根柱子加深、其余变淡，线上冒出脉冲点，标题数字换成那个月的会话，标题里带着那个月的转化率。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]">
          <MeiComboChartCard
            v-model:range="range"
            title="会话数"
            :bar="{ key: 'sessions', label: '会话数' }"
            :line="{ key: 'rate', label: '转化率', color: 'chart-6', format: (n) => `${n.toFixed(1)}%` }"
            :ranges="ranges"
            tiles
            @hover="(index) => (hovered = index)"
          />
        </div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">周期 {{ rangeLabel }} · 悬停第 {{ hovered === null ? '（无）' : hovered }} 项</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="w-full max-w-[560px]"><MeiComboChartCard :bar="{ key: 'orders', label: '订单' }" :line="{ key: 'aov', label: '客单价', color: 'chart-3', format: format.currency }" range="本季度" :delta="-0.012" :data="[{ label: '第 1 周', orders: 320, aov: 46 }, { label: '第 2 周', orders: 410, aov: 52 }, { label: '第 3 周', orders: 380, aov: 49 }, { label: '第 4 周', orders: 520, aov: 61 }, { label: '第 5 周', orders: 610, aov: 58 }, { label: '第 6 周', orders: 590, aov: 64 }]" /></div>
    </section>
  </div>
</template>
