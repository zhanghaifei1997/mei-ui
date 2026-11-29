<script setup lang="ts">
import { MeiStatCards, RiCoinsFill, RiShoppingBasket2Fill, useFormat, type Stat } from '@mei/ui';

// 使用你自己的数据；金额与计数走岛的格式化
const format = useFormat();
const stats: Stat[] = [
  {
    icon: RiCoinsFill,
    label: '总收入',
    value: format.currency(152313.92),
    delta: '16%',
    deltaColor: 'lime', // lime | rose | neutral：同时决定角标的图标
    tone: 'blue', // 图标底的色调（footer 变体）
    caption: '较上月', // 底部色带的说明（footer 变体）
    hint: '所有渠道的收入总额。', // 信息提示框（footer 变体）
  },
  {
    icon: RiShoppingBasket2Fill,
    label: '总订单',
    value: format.number(25162),
    delta: '20%',
    deltaColor: 'lime',
    tone: 'orange',
  },
];

// 六种图标底色各出现一次
const tones: Stat[] = [
  { icon: RiCoinsFill, label: '蓝色', value: '1', delta: '+1%', deltaColor: 'lime', tone: 'blue' },
  { icon: RiCoinsFill, label: '橙色', value: '2', delta: '-2%', deltaColor: 'rose', tone: 'orange' },
  { icon: RiCoinsFill, label: '紫色', value: '3', delta: '3%', deltaColor: 'neutral', tone: 'purple' },
  { icon: RiCoinsFill, label: '粉色', value: '4', delta: '+4%', deltaColor: 'lime', tone: 'pink' },
  { icon: RiCoinsFill, label: '天蓝', value: '5', delta: '-5%', deltaColor: 'rose', tone: 'sky' },
  { icon: RiCoinsFill, label: '翠绿', value: '6', delta: '0%', deltaColor: 'neutral', tone: 'emerald' },
];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex min-h-52 flex-col gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 默认变体：图标、标签、数值、涨跌角标 -->
        <div>
          <p class="mb-3 text-caption-1-medium text-text-tertiary">variant="plain"（默认）</p>
          <MeiStatCards />
        </div>
        <!-- footer 变体：图标底 + 标签、大号数值、底部色带 -->
        <div>
          <p class="mb-3 text-caption-1-medium text-text-tertiary">variant="footer"</p>
          <MeiStatCards variant="footer" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">使用自己的数据</h2>
      <div class="flex min-h-52 flex-col justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiStatCards variant="footer" :stats="stats" />
        <MeiStatCards variant="footer" :stats="tones" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">列数与数量</h2>
      <div class="flex min-h-52 flex-col justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiStatCards :columns="2" />
        <MeiStatCards :columns="1" :count="2" variant="footer" />
      </div>
    </section>
  </div>
</template>
