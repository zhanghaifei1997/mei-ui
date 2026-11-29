<script setup lang="ts">
import { computed, ref } from 'vue';
import { MeiFunnelChartCard, useFormat, type FunnelChartRange, type FunnelChartStage } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 FunnelChartCard，未使用其源码。
const format = useFormat();
const stages: FunnelChartStage[] = [
  { label: '链接已打开', value: 214 },
  { label: '已开始', value: 126 },
  { label: '已完成', value: 83 },
  { label: '已转换', value: 44, color: 'chart-3' },
];
const ranges: FunnelChartRange[] = [
  { id: '7d', label: '过去 7 天', delta: 0.038, stages },
  { id: '30d', label: '过去 30 天', delta: 0.042, stages: stages.map((stage) => ({ ...stage, value: Math.round(stage.value * 4.1) })) },
  { id: '90d', label: '过去 90 天', delta: 0.097, stages: stages.map((stage) => ({ ...stage, value: Math.round(stage.value * 11.6) })) },
];
const range = ref('7d');
const rangeLabel = computed(() => ranges.find((entry) => entry.id === range.value)?.label ?? '');
const hovered = ref<number | null>(null);
const money = (value: number) => format.currency(value, { maximumFractionDigits: 0 });
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">每个阶段一根柱子，高度是相对漏斗顶部的比例，柱子右侧收成一个脖子接进下一阶段；柱子中间的胶囊写着它留下了多少。悬停哪个阶段，其余变淡，标题数字换成它的值。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiFunnelChartCard v-model:range="range" title="注册漏斗" :ranges="ranges" tiles @hover="(index) => (hovered = index)" /></div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">周期 {{ rangeLabel }} · 悬停第 {{ hovered === null ? '（无）' : hovered }} 个阶段</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">形状与单色</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiFunnelChartCard title="招聘" shape="sharp" range="本季度" :stages="[{ label: '已投递', value: 132 }, { label: '初筛通过', value: 74 }, { label: '已面试', value: 31 }, { label: '已录用', value: 12 }]" /></div>
        <div class="w-full max-w-[560px]"><MeiFunnelChartCard title="下单漏斗" mono :ranges="[{ id: 'q', label: '本季度', stages: [{ label: '加入购物车', value: 1860 }, { label: '填写信息', value: 1210 }, { label: '已支付', value: 940 }] }]" :format="money" /></div>
        <div class="w-full max-w-[560px]"><MeiFunnelChartCard title="直角单色" mono shape="sharp" range="本周" :stages="stages.slice(0, 3)" /></div>
      </div>
    </section>
  </div>
</template>
