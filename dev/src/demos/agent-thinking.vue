<script setup lang="ts">
import { MeiAgentThinking } from '@mei/ui';

// 上游文档页的小节：点波 · 点旋转 · 星星 · 无限 · 标签、音调和计时器
const stages = [
  { title: '点波', hint: 'variant="wave"——默认。点阵上一道斜向波前从左上滑向右下' },
  { title: '点旋转', hint: 'variant="spin"——一个亮点沿点阵顺时针绕圈，身后拖着渐隐的尾巴' },
  { title: '星星', hint: 'variant="stars"——五颗星错峰闪烁；默认用淡色调（subtle）' },
  { title: '无限', hint: 'variant="infinity"——一段彗尾沿 8 字轨迹巡游' },
];
const variants = ['wave', 'spin', 'stars', 'infinity'] as const;
</script>

<template>
  <div>
    <section v-for="(stage, index) in stages" :key="stage.title">
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">{{ stage.title }}</h2>
      <!-- 放在输入框上方，是它的实际位置 -->
      <div class="flex min-h-52 flex-col justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex items-center justify-between gap-6">
          <MeiAgentThinking :variant="variants[index]" />
          <p class="max-w-md text-right text-caption-1-medium text-text-tertiary">{{ stage.hint }}</p>
        </div>
        <div class="flex h-13 items-center gap-3 rounded-full border border-border-button-default bg-background-primary-default px-5">
          <span class="flex-1 text-body-regular text-text-tertiary">回复这条话题…</span>
          <span class="flex size-8 items-center justify-center rounded-full bg-background-tertiary-default text-foreground-icon-secondary">
            <span class="size-2.5 rounded-full bg-current" />
          </span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">标签、音调和计时器</h2>
      <div class="flex min-h-52 flex-col justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 状态文案与计时器 -->
        <div class="flex flex-wrap items-center gap-x-12 gap-y-4">
          <MeiAgentThinking variant="spin" label="正在搜索文档" />
          <MeiAgentThinking variant="wave" :show-timer="false" />
        </div>

        <!-- 每种变体的默认音调（星星是淡色）；用 tone 覆盖 -->
        <div class="flex flex-wrap items-center gap-x-12 gap-y-4">
          <MeiAgentThinking variant="infinity" tone="accent" />
          <MeiAgentThinking variant="wave" tone="subtle" />
          <MeiAgentThinking variant="spin" tone="primary" label="正在读取 3 个文件" />
        </div>

        <!-- 静态标签代替流动的微光 -->
        <div class="flex flex-wrap items-center gap-x-12 gap-y-4">
          <MeiAgentThinking variant="wave" :shimmer="false" />
          <MeiAgentThinking variant="stars" :shimmer="false" label="正在收集资料" />
        </div>
      </div>
    </section>
  </div>
</template>
