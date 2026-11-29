<script setup lang="ts">
import { ref } from 'vue';
import { MeiRadialChartCard, type RadialChartItem } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 RadialChartCard，未使用其源码。
const browsers: RadialChartItem[] = [
  { label: '其他', value: 84 },
  { label: 'Edge', value: 158 },
  { label: 'Firefox', value: 171 },
  { label: 'Safari', value: 196 },
  { label: 'Chrome', value: 249, color: 'chart-6' },
];
const visitors: RadialChartItem[] = [{ label: '访客', value: 1260 }];
const devices: RadialChartItem[] = [
  { label: '桌面端', value: 1260 },
  { label: '移动端', value: 570 },
  { label: '平板', value: 160 },
];
// 五项：图块排成 3 + 2
const channels: RadialChartItem[] = [
  { label: '直接访问', value: 640 },
  { label: '自然搜索', value: 520 },
  { label: '外部链接', value: 310 },
  { label: '社交媒体', value: 220 },
  { label: '邮件', value: 140 },
];
const range = ref('7d');
const hovered = ref<number | null>(null);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">一环一项</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">第一项在最里圈，每环画在自己的轨道上。悬停哪个环（或它的图块），它加深一档、标题数字换成它的值，其余变淡。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[480px]">
          <MeiRadialChartCard title="访客" :data="browsers" :max="280" :delta="0.052" range="过去 7 天" tiles @hover="(index) => (hovered = index)" />
        </div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">悬停第 {{ hovered === null ? '（无）' : hovered }} 项</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">六种外观</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[360px]"><MeiRadialChartCard variant="labels" :data="browsers" :max="280" /></div>
        <div class="w-full max-w-[360px]"><MeiRadialChartCard variant="grid" :data="browsers" :max="280" /></div>
        <div class="w-full max-w-[360px]"><MeiRadialChartCard v-model:range="range" variant="gauge" :data="visitors" :max="2000" :ranges="[{ id: '7d', label: '过去 7 天', data: visitors, max: 2000, delta: 0.052 }, { id: '30d', label: '过去 30 天', data: [{ label: '访客', value: 4820 }], max: 6000, delta: 0.081 }]" /></div>
        <div class="w-full max-w-[360px]"><MeiRadialChartCard variant="solid" :data="visitors" :max="2000" :delta="0.052" range="过去 7 天" /></div>
        <div class="w-full max-w-[360px]"><MeiRadialChartCard variant="stacked" title="设备" :data="devices" :max="2300" :delta="0.052" range="过去 7 天" tiles /></div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">带图块</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">图下面每项一个小图块，一行三块，最后一行占满——五项就是 3 + 2。悬停图块和悬停环是同一件事。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[360px]"><MeiRadialChartCard variant="stacked" title="设备" :data="devices" :max="2300" :delta="0.052" range="过去 7 天" tiles /></div>
        <div class="w-full max-w-[360px]">
          <MeiRadialChartCard variant="labels" title="渠道" :data="channels" :max="900" :delta="-0.018" range="过去 7 天" tiles />
        </div>
      </div>
    </section>
  </div>
</template>
