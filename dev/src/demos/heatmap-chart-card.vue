<script setup lang="ts">
import { ref } from 'vue';
import { MeiHeatmapChartCard, type HeatmapChartRow } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 HeatmapChartCard，未使用其源码。
const rows: HeatmapChartRow[] = [
  { label: '华东', values: [38, 44, 51, 57, 66, 71] },
  { label: '华南', values: [34, 36, 43, 48, 54, 61] },
  { label: '华北', values: [19, 23, 27, 33, 38, 45] },
  { label: '西部', values: [11, 13, 14, 18, 22, 26] },
];
const ranges = [
  { id: 'h1', label: '2024 上半年', rows, max: 75, delta: 0.118 },
  { id: 'h2', label: '2024 下半年', rows: rows.map((row) => ({ ...row, values: row.values.map((value) => (value === undefined ? undefined : Math.round(value * 1.24))) })), max: 95, delta: 0.064 },
];
const hovered = ref<string>('（无）');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡：工作日 × 时段</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">单元格把强调色按数值混进图表轨道色，所以深浅在两种主题下都跟着走。悬停某个单元格，它出现描边、所在行列的标签变深，标题数字换成它的值。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiHeatmapChartCard title="活跃用户" :delta="0.052" range="过去 7 天" @hover="(at) => (hovered = at ? `第 ${at.row} 行第 ${at.column} 列` : '（无）')" /></div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">悬停 {{ hovered }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自己的行列</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiHeatmapChartCard title="各区域营收" :columns="['3月', '4月', '5月', '6月', '7月', '8月']" :rows="rows" color="chart-7" :max="80" :delta="0.118" :ranges="ranges" /></div>
        <div class="w-full max-w-[560px]"><MeiHeatmapChartCard title="客服负载" color="chart-3" range="本周" :columns="['周一', '周二', '周三', '周四', '周五']" :rows="[{ label: '在线聊天', values: [12, 18, 9, 22, 31] }, { label: '邮件', values: [40, 36, undefined, 28, 19] }, { label: '电话', values: [6, 7, 4, 5, 9] }]" /></div>
      </div>
    </section>
  </div>
</template>
