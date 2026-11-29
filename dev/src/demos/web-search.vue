<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  MeiAgentThinking,
  MeiBrandMark,
  MeiButton,
  MeiWebSearch,
  RiGlobalLine,
  RiLightbulbLine,
  RiRestartLine,
  RiSearchLine,
  SOCIAL_COLOR_LOGOS,
  type WebSearchStep,
} from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 WebSearch，未使用其源码。
const steps: WebSearchStep[] = [
  { label: '查了 2 轮资料', icon: RiSearchLine, heading: true, dwell: 1800 },
  {
    label: '看设计系统的定价都有什么说法',
    icon: RiLightbulbLine,
    meta: '6 条结果',
    dwell: 2200,
    sources: [
      { title: '组件库怎么定价格：按人、按项目还是按年', domain: 'design.systems', href: 'https://example.com/pricing', brand: 'figma' },
      { title: '我们买了一套设计系统，这是账单', domain: 'www.linkedin.com', href: 'https://example.com/invoice', brand: 'linkedin' },
      { title: '自己写一套要多少人天', domain: 'news.ycombinator.com', brand: 'github' },
      { title: '开源和付费组件库的差别在哪', domain: 'www.reddit.com', href: 'https://example.com/open-vs-paid', brand: 'reddit' },
    ],
  },
  { label: '在 X 上搜', query: '设计系统 定价 对比', brand: 'x', meta: '9 条帖子', dwell: 1900 },
  { label: '在 Reddit 上搜', query: 'r/vuejs 组件库 值不值得买', brand: 'reddit', meta: '14 个讨论', dwell: 1900 },
  { label: '把最相关的三条读完', icon: RiLightbulbLine },
];

// 换 key 即重新运行；真实事件驱动时传 revealed（一行算 1，带来源的步骤算 2）
const run = ref(0);
const complete = ref(false);
const restart = () => {
  complete.value = false;
  run.value += 1;
};

// 站点标记：品牌 id 命中 MeiUI 自带的标记集就画它的 logo；别的站画地球，或者自己给一个图标
const brands = computed(() => Object.keys(SOCIAL_COLOR_LOGOS));
const brandSteps = (brand: string): WebSearchStep[] => [
  { label: `在 ${brand} 上搜了`, query: '组件库 定价', brand, meta: '5 条结果' },
  { label: '看了仓库', brand: 'github' },
  { label: '搜了 3 轮', icon: RiSearchLine },
  { label: '打开了一个不认识的站', brand: 'acme-notes', meta: '回退：地球图标' },
  { label: '打开了你们自己的站', brand: 'intranet', icon: RiGlobalLine },
];

// 节奏：dwell 是一行停下多久（毫秒）再露出下一行
const paceRun = ref(0);
const paceSteps = (dwell: number): WebSearchStep[] => [
  { label: '搜了 3 轮', icon: RiSearchLine, heading: true, dwell },
  { label: '在查团队都为哪些东西付费', meta: '5 条结果', dwell },
  { label: '在 X 上搜了', query: '设计系统 定价', brand: 'x', dwell },
  { label: '读完了最相关的三条', icon: RiLightbulbLine },
];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">研究轨迹</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        智能体搜了什么、敲了什么关键词、打开了哪些站，一行行画出来。带来源的步骤会在下一拍多出一行「来源」，点开是链接。
      </p>
      <div class="flex min-h-[420px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[560px] flex-col gap-3">
          <MeiWebSearch :key="run" :steps="steps" @complete="complete = true" />
          <MeiAgentThinking v-if="!complete" variant="stars" tone="subtle" label="处理中" />
          <MeiButton v-if="complete" variant="secondary" :leading-icon="RiRestartLine" class="w-fit" @click="restart">再搜一次</MeiButton>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">由事件驱动</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        传 <code class="font-mono">:revealed="4"</code> 就完全由外面控制进度；这里固定露到第 4 行，来源默认展开。
      </p>
      <div class="flex min-h-[200px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiWebSearch :steps="steps" :revealed="4" default-expanded />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">站点标记</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        <code class="font-mono">brand="figma"</code> 这样传品牌 id：设计系统已经会画的标记直接用；不在标记集里的站画一个地球，也可以用
        <code class="font-mono">:icon="RiGlobalLine"</code> 换成任意图标。下面是标记集里的全部 {{ brands.length }} 个。
      </p>
      <div class="flex flex-col gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap items-center gap-3">
          <MeiBrandMark v-for="brand in brands" :key="brand" :brand="brand" :size="28" :label="brand" />
        </div>
        <div class="flex min-h-[180px] flex-wrap items-center justify-center gap-10">
          <div class="flex w-full max-w-[480px] flex-col gap-2">
            <MeiWebSearch :steps="brandSteps('reddit')" :revealed="5" />
            <p class="text-caption-1-medium text-text-tertiary">第 2、5 行是回退：一个落在有标记的站上，一个没有</p>
          </div>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">节奏</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        <code class="font-mono">:dwell="600"</code> 表示这一行停下 600 毫秒再露出下一行。左边 600ms，右边 2400ms；最后一行没有设置，直接落下。
      </p>
      <div class="flex min-h-[220px] flex-wrap items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[420px] flex-col gap-3">
          <MeiWebSearch :key="`fast-${paceRun}`" :steps="paceSteps(600)" />
          <span class="text-caption-1-medium text-text-tertiary">:dwell="600"</span>
        </div>
        <div class="flex w-full max-w-[420px] flex-col gap-3">
          <MeiWebSearch :key="`slow-${paceRun}`" :steps="paceSteps(2400)" />
          <span class="text-caption-1-medium text-text-tertiary">:dwell="2400"</span>
        </div>
        <MeiButton variant="secondary" :leading-icon="RiRestartLine" class="w-fit" @click="paceRun += 1">两边同时重跑</MeiButton>
      </div>
    </section>
  </div>
</template>
