<script setup lang="ts">
import { MeiOrdersChartCard, MeiRevenueChartCard } from '@mei/ui';
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiRevenueChartCard class="max-w-[560px] flex-1" />
        <MeiOrdersChartCard class="max-w-[560px] flex-1" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">并排展示</h2>
      <div class="flex min-h-52 flex-col gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap gap-6">
          <MeiRevenueChartCard class="min-w-[320px] flex-1" />
          <MeiOrdersChartCard class="min-w-[320px] flex-1" />
        </div>
        <p class="text-caption-1-medium text-text-tertiary">悬停某个月份：标题切换为该月的数字，并与去年同期比较；数字带缓动计数，标题淡入。</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自定义数据与标题</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiRevenueChartCard
          title="月度订阅收入"
          :data="[
            { label: '1月', current: 4200, previous: 3800 },
            { label: '2月', current: 4600, previous: 3900 },
            { label: '3月', current: 4400, previous: 4100 },
            { label: '4月', current: 5100, previous: 4300 },
            { label: '5月', current: 4900, previous: 4700 },
            { label: '6月', current: 5800, previous: 4600 },
          ]"
          class="max-w-[420px] flex-1"
        />
        <MeiOrdersChartCard
          title="退款"
          :data="[
            { label: '1月', current: 120, previous: 160 },
            { label: '2月', current: 110, previous: 150 },
            { label: '3月', current: 95, previous: 140 },
            { label: '4月', current: 130, previous: 120 },
            { label: '5月', current: 85, previous: 135 },
            { label: '6月', current: 70, previous: 125 },
          ]"
          class="max-w-[420px] flex-1"
        />
      </div>
    </section>
  </div>
</template>
