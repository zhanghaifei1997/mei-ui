<script setup lang="ts">
import { ref } from 'vue';
import { MeiSankeyChartCard, useFormat, type SankeyChartLink, type SankeyChartNode } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 SankeyChartCard，未使用其源码。
const nodes: SankeyChartNode[] = [
  { name: '深度工作', color: 'chart-7' },
  { name: '会议', color: 'chart-5' },
  { name: '评审', color: 'chart-8' },
  { name: '事务', color: 'chart-6' },
  { name: '学习', color: 'chart-3' },
];
const links: SankeyChartLink[] = [
  { source: '深度工作', target: '构建', value: 15.4 },
  { source: '深度工作', target: '写作', value: 11.2 },
  { source: '深度工作', target: '消息', value: 3.1 },
  { source: '会议', target: '沟通', value: 9.6 },
  { source: '会议', target: '消息', value: 4.4 },
  { source: '会议', target: '规划', value: 3.2 },
  { source: '评审', target: '写作', value: 5.8 },
  { source: '评审', target: '消息', value: 2.6 },
  { source: '事务', target: '规划', value: 6.1 },
  { source: '事务', target: '消息', value: 5.3 },
  { source: '事务', target: '沟通', value: 2.2 },
  { source: '学习', target: '写作', value: 4.4 },
  { source: '学习', target: '构建', value: 3.3 },
];
const hovered = ref<string>('（无）');
const format = useFormat();
const hours = (value: number) => `${value.toFixed(1)} 小时`;
// 预算的值以千元为单位，按人民币紧凑显示：420 → ¥42万
const budget = (value: number) => format.currency(value * 1000, { notation: 'compact', maximumFractionDigits: 1, minimumFractionDigits: 0 });
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">左边是来源（名字和数值），右边是去向（名字和占全部流入的份额），中间的每条带子用来源的颜色。悬停某个节点或某条带子，其余的淡出，标题数字跟着走。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[640px]">
          <MeiSankeyChartCard title="时间去向" :nodes="nodes" :links="links" :format="hours" range="本周" :axis-labels="['追踪时长', '占追踪时长的份额']" @hover="(at) => (hovered = at ? ('node' in at ? at.node : `第 ${at.link} 条`) : '（无）')" />
        </div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">悬停 {{ hovered }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">按索引引用节点、周期下拉</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[640px]">
          <MeiSankeyChartCard
            title="预算"
            :nodes="[{ name: '产品', color: 'chart-6' }, { name: '市场', color: 'chart-8' }, { name: '平台', color: 'neutral' }]"
            :ranges="[
              { id: 'q1', label: '第一季度', links: [{ source: 0, target: '薪资', value: 420 }, { source: 0, target: '工具', value: 80 }, { source: 1, target: '广告', value: 260 }, { source: 1, target: '工具', value: 40 }, { source: 2, target: '薪资', value: 210 }, { source: 2, target: '云服务', value: 150 }] },
              { id: 'q2', label: '第二季度', links: [{ source: 0, target: '薪资', value: 460 }, { source: 0, target: '工具', value: 96 }, { source: 1, target: '广告', value: 318 }, { source: 1, target: '工具', value: 45 }, { source: 2, target: '薪资', value: 224 }, { source: 2, target: '云服务', value: 172 }] },
            ]"
            :format="budget"
          />
        </div>
      </div>
    </section>
  </div>
</template>
