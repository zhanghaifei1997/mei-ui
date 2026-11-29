<script setup lang="ts">
import { MeiOrdersChartCard, MeiRevenueChartCard, type OrdersPoint } from '@mei/ui';

// 每月一个点。current 是今年，previous 是去年同月；标题和增量标签都由它们算出来
const paidOrders: OrdersPoint[] = [
  { label: '1月', current: 940, previous: 1120 },
  { label: '2月', current: 1010, previous: 980 },
  { label: '3月', current: 1180, previous: 1040 },
  { label: '4月', current: 1090, previous: 1010 },
  { label: '5月', current: 1260, previous: 1150 },
  { label: '6月', current: 1340, previous: 1210 },
  { label: '7月', current: 1290, previous: 1320 },
  { label: '8月', current: 1410, previous: 1250 },
  { label: '9月', current: 1520, previous: 1390 },
  { label: '10月', current: 1480, previous: 1300 },
  { label: '11月', current: 1390, previous: 1180 },
  { label: '12月', current: 1465, previous: 1240 },
];
</script>

<template>
  <div class="flex flex-col gap-8">
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiOrdersChartCard class="w-full max-w-[560px]" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">使用自己的数据</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiOrdersChartCard :data="paidOrders" title="已付款订单" class="w-full max-w-[560px]" />
      </div>
      <!-- check-copy:ignore -->
      <p class="mt-2 text-caption-1-medium text-text-tertiary">传入 <code class="font-mono">data</code> 与 <code class="font-mono">title</code>：十二个 <code class="font-mono">{ label, current, previous }</code> 数据点。悬停某个月份时标题换成该月的数字，并与去年同期比较。</p>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">并排展示</h2>
      <div class="flex min-h-52 flex-col justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 两张免费图表并排；默认都是 344px 高 -->
        <div class="flex flex-col gap-4 xl:flex-row">
          <MeiRevenueChartCard class="min-w-0 flex-1" />
          <MeiOrdersChartCard class="min-w-0 flex-1" />
        </div>
      </div>
    </section>
  </div>
</template>
