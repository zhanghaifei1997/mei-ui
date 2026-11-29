<script setup lang="ts">
import { ref } from 'vue';
import { MeiScatterChartCard, useFormat, type ScatterChartSeries } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 ScatterChartCard，未使用其源码。
const plans: ScatterChartSeries[] = [
  { label: '起步版', points: [{ x: 11, y: 168, z: 36, label: '甲公司' }, { x: 19, y: 246, z: 52, label: '乙工作室' }, { x: 24, y: 198, z: 44 }, { x: 29, y: 312, z: 60 }, { x: 36, y: 274, z: 48 }, { x: 41, y: 356, z: 66 }] },
  { label: '成长版', color: 'chart-6', points: [{ x: 47, y: 428, z: 70 }, { x: 56, y: 502, z: 84 }, { x: 63, y: 476, z: 78 }, { x: 71, y: 596, z: 92 }, { x: 78, y: 634, z: 96 }] },
  { label: '规模版', color: 'chart-5', points: [{ x: 74, y: 812, z: 110, label: '丙集团' }, { x: 83, y: 946, z: 126 }, { x: 91, y: 1024, z: 138 }, { x: 97, y: 1188, z: 150 }] },
];
const hovered = ref<string>('（无）');
// 收入是人民币整元；横轴的会话数以千为单位
const format = useFormat();
const money = (value: number) => format.currency(value, { maximumFractionDigits: 0 });
const sessions = (value: number) => format.number(value * 1000);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡：气泡</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">两条数值轴，一个点一条记录；数据里带第三个量时，点的大小也编码它。指到哪个点，标题换成那条记录，其余系列变淡；图下是两个轴的标题，再下面是各系列的平均值。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]">
          <MeiScatterChartCard title="每个账户的收入" :series="plans" :axis-labels="['会话数', '收入']" :format="money" :format-x="sessions" range="本季度" :delta="0.068" tiles @hover="(at) => (hovered = at ? `系列 ${at.series} · 第 ${at.index} 个` : '（无）')" />
        </div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">悬停 {{ hovered }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[560px]"><MeiScatterChartCard title="普通圆点" :series="plans" :bubble="false" range="本季度" /></div>
        <div class="w-full max-w-[560px]"><MeiScatterChartCard title="无气泡" /></div>
      </div>
    </section>
  </div>
</template>
