<script setup lang="ts">
import { computed, ref } from 'vue';
import { MeiEarningsChartCard } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 EarningsChartCard，未使用其源码。
const RANGE_LABELS: Record<string, string> = { week: '每周', month: '每月', year: '每年' };
const range = ref('month');
const rangeLabel = computed(() => RANGE_LABELS[range.value] ?? range.value);
const hovered = ref<number | null>(-1);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡：带轨道的柱</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">每根柱子背后是一根满高的轨道，柱子从底部长上来；周 / 月 / 年切换，标题是累计金额。指到哪根柱子，轨道外圈出现描边，数字换成那个周期的值。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiEarningsChartCard v-model:range="range" @hover="(index) => (hovered = index)" /></div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">周期 {{ rangeLabel }} · 悬停第 {{ hovered === null ? '（无）' : hovered }} 项</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自己的数据</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]">
          <MeiEarningsChartCard title="打款" color="chart-3" range="过去 6 周" :delta="0.072" :data="[{ label: '第 1 周', value: 1200 }, { label: '第 2 周', value: 0 }, { label: '第 3 周', value: 2750 }, { label: '第 4 周', value: 1940 }, { label: '第 5 周', value: 3310 }, { label: '第 6 周', value: 4020 }]" />
        </div>
      </div>
    </section>
  </div>
</template>
