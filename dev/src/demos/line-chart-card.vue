<script setup lang="ts">
import { ref } from 'vue';
import { MeiLineChartCard, formatInteger, useFormat, type LineChartRange } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 LineChartCard，未使用其源码。
const ranges: LineChartRange[] = [
  { id: 'week', label: '每周', delta: 0.064, data: [
    { label: '一', value: 1840 }, { label: '二', value: 2260 }, { label: '三', value: 3120 }, { label: '四', value: 2740 }, { label: '五', value: 3980 }, { label: '六', value: 2640 }, { label: '日', value: 4160 },
  ] },
  { id: 'month', label: '每月', delta: 0.094, data: [
    { label: '1月', value: 1240 }, { label: '2月', value: 1860 }, { label: '3月', value: 2520 }, { label: '4月', value: 2110 }, { label: '5月', value: 2260 }, { label: '6月', value: 1740 }, { label: '7月', value: 1980 }, { label: '8月', value: 3140 }, { label: '9月', value: 3580 }, { label: '10月', value: 2610 }, { label: '11月', value: 2340 }, { label: '12月', value: 4120 },
  ] },
  { id: 'year', label: '每年', delta: 0.182, data: [
    { label: '2021', value: 38200 }, { label: '2022', value: 44600 }, { label: '2023', value: 41900 }, { label: '2024', value: 52300 }, { label: '2025', value: 61100 }, { label: '2026', value: 74800 },
  ] },
];
const range = ref('month');
const hovered = ref<string | number | null>('（无）');
// 金额走岛的格式化：默认人民币，不带小数
const format = useFormat();
const money = (value: number) => format.currency(value, { maximumFractionDigits: 0 });
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡：周期切换、悬停换数字</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">折线自己画出来，面积淡淡地铺在同色里；指针落到哪个类别，虚线光标和脉冲点就跟过去，标题数字换成那一天的值。三个周期各自带数据和涨跌。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]">
          <MeiLineChartCard v-model:range="range" title="收入" :ranges="ranges" :format="money" @hover="(index) => (hovered = index)" />
        </div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">当前周期 {{ ranges.find((item) => item.id === range)?.label ?? range }} · 悬停第 {{ hovered }} 项</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]">
          <MeiLineChartCard title="访客数" shape="sharp" color="chart-6" :ranges="ranges" control="dropdown" :format="formatInteger" />
        </div>
        <div class="w-full max-w-[560px]">
          <MeiLineChartCard title="部署" color="chart-1" range="本季度" :delta="-0.036" caption="次部署" :data="ranges[1]!.data.slice(0, 6)" :format="formatInteger" />
        </div>
      </div>
    </section>
  </div>
</template>
