<script setup lang="ts">
import { ref } from 'vue';
import { MeiRadarChartCard, type RadarChartRow } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 RadarChartCard，未使用其源码。
const data: RadarChartRow[] = [
  { label: '速度', desktop: 164, mobile: 72 },
  { label: '覆盖', desktop: 281, mobile: 176 },
  { label: '留存', desktop: 213, mobile: 108 },
  { label: '转化', desktop: 246, mobile: 171 },
  { label: '复购', desktop: 188, mobile: 121 },
  { label: '推荐', desktop: 197, mobile: 134 },
];
const series = [
  { key: 'desktop', label: '桌面端' },
  { key: 'mobile', label: '移动端', color: 'chart-6' },
];
const hovered = ref<number | null>(null);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡：填充 + 顶点圆点</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">一根辐条一个维度，四圈网格；每个系列一个多边形。悬停某个维度，那根辐条上的点亮起并脉冲，标题数字换成那个维度上各系列的值。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[480px]">
          <MeiRadarChartCard title="访客" :data="data" :series="series" :max="320" :delta="0.052" range="1–6 月" tiles @hover="(index) => (hovered = index)" />
        </div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">悬停第 {{ hovered === null ? '（无）' : hovered }} 个维度</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[420px]"><MeiRadarChartCard title="仅圆点" variant="dots" :data="data" :series="series.slice(0, 1)" range="1–6 月" /></div>
        <div class="w-full max-w-[420px]"><MeiRadarChartCard title="仅线条" variant="lines" :data="data" :series="series" range="1–6 月" /></div>
        <div class="w-full max-w-[420px]"><MeiRadarChartCard variant="score" :alert-below="0.3" tiles /></div>
      </div>
    </section>
  </div>
</template>
