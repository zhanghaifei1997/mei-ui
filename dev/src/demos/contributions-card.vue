<script setup lang="ts">
import { ref } from 'vue';
import { MeiContributionsCard } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 ContributionsCard，未使用其源码。
const color = ref<'chart-5' | 'chart-2' | 'chart-6' | 'chart-3'>('chart-5');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">一天一格、一周一列，四档深浅只用一种强调色。标题是这一年的总数，上面的图块是这一年加起来的几个数；悬停某天，标题换成那一天的数。</p>
      <div class="flex flex-wrap items-center gap-2 text-caption-1-regular text-text-tertiary">
        <span>强调色</span>
        <button
          v-for="(entry, index) in ['chart-5', 'chart-2', 'chart-6', 'chart-3'] as const"
          :key="entry"
          type="button"
          class="size-6 cursor-pointer rounded-full outline-none ring-offset-2 ring-offset-background-secondary-default focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :class="color === entry && 'ring-2 ring-border-focus-ring'"
          :style="{ background: `var(--mei-color-${entry})` }"
          :aria-label="`强调色 ${index + 1}`"
          :aria-pressed="color === entry"
          @click="color = entry"
        />
      </div>
      <div class="mt-3 w-full max-w-[1120px]"><MeiContributionsCard :color="color" /></div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[1120px]"><MeiContributionsCard title="提交" color="chart-2" :week-starts-on="1" range="过去 12 个月" :tiles="false" /></div>
        <div class="w-full max-w-[1120px]"><MeiContributionsCard title="智能体运行" color="chart-6" :tiles="[{ label: '运行次数', value: '1,204' }, { label: '令牌数', value: '94 亿' }, { label: '最长任务', value: '3 小时 12 分' }]" /></div>
      </div>
    </section>
  </div>
</template>
