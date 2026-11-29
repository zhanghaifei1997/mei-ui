<script setup lang="ts">
import { computed, ref } from 'vue';
import { MeiAreaChartCard, type AreaChartRange, type AreaChartRow } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 AreaChartCard，未使用其源码。
const rows: AreaChartRow[] = [
  { label: '3月', search: 2240, social: 1060, email: 820 },
  { label: '4月', search: 2870, social: 1330, email: 790 },
  { label: '5月', search: 2610, social: 1270, email: 860 },
  { label: '6月', search: 3390, social: 1740, email: 940 },
  { label: '7月', search: 3120, social: 1590, email: 1010 },
  { label: '8月', search: 3860, social: 2090, email: 1180 },
];
const series = [
  { key: 'search', label: '搜索' },
  { key: 'social', label: '社交' },
  { key: 'email', label: '邮件' },
];
const ranges: AreaChartRange[] = [
  { id: 'now', label: '今年', delta: 0.082, data: rows },
  { id: 'prev', label: '去年', delta: -0.036, data: rows.map((row) => ({ ...row, search: Number(row.search) * 0.8, social: Number(row.social) * 0.65, email: Number(row.email) * 0.9 })) },
];
const range = ref('now');
const rangeLabel = computed(() => ranges.find((entry) => entry.id === range.value)?.label ?? '');
const hovered = ref<string>('（无）');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">堆叠：读作总量</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">几个系列叠成层，每层是同色的渐变。指针落到哪一类，标题换成那一类的合计，下面的图块换成那一类的值；指到哪一层，其余的层变淡。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]">
          <MeiAreaChartCard v-model:range="range" title="访客" :data="rows" :series="series" :ranges="ranges" tiles @hover="(at) => (hovered = at ? `第 ${at.index} 类第 ${at.series} 层` : '（无）')" />
        </div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">周期 {{ rangeLabel }} · 悬停 {{ hovered }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiAreaChartCard title="访客" variant="overlap" :data="rows" :series="series" range="今年" :delta="0.082" tiles /></div>
        <div class="w-full max-w-[560px]"><MeiAreaChartCard title="渠道占比" variant="percent" shape="sharp" :data="rows" :series="series" range="今年" :delta="0.031" tiles /></div>
        <div class="w-full max-w-[560px]"><MeiAreaChartCard title="直角堆叠" shape="sharp" /></div>
      </div>
    </section>
  </div>
</template>
