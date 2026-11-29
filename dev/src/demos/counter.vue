<script setup lang="ts">
import { MeiButton, MeiCounter, MeiKbd, MeiStatusDot } from '@mei/ui';

const nav = [
  { label: '首页', count: undefined },
  { label: '组件', count: 48 },
  { label: '收件箱', count: 3 },
  { label: '草稿箱', count: 12 },
];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">计数器</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[260px] flex-col gap-0.5 rounded-2xl bg-background-secondary-default p-2">
          <div v-for="item in nav" :key="item.label" class="flex items-center justify-between rounded-2lg px-3 py-2 text-body-medium text-text-primary" :class="item.label === '组件' ? 'bg-button-ghost-background text-button-ghost-foreground' : ''">
            <span>{{ item.label }}</span>
            <MeiCounter v-if="item.count !== undefined" :color="item.label === '组件' ? 'primary' : 'neutral'">{{ item.count }}</MeiCounter>
          </div>
        </div>
        <div class="flex items-center gap-3">
          <MeiCounter color="primary">3</MeiCounter>
          <MeiCounter color="neutral">12</MeiCounter>
          <MeiCounter>999+</MeiCounter>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">状态点</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex items-center gap-2 text-body-medium text-text-primary"><MeiStatusDot color="green" /> 活跃</div>
        <div class="flex items-center gap-2 text-body-medium text-text-primary"><MeiStatusDot color="yellow" /> 等待中</div>
        <div class="flex items-center gap-2 text-body-medium text-text-primary"><MeiStatusDot color="indigo" /> 审核中</div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">快捷键提示</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[260px] items-center gap-2 rounded-full bg-background-tertiary-default p-2 text-body-medium text-text-tertiary">
          <span class="flex-1 ps-2">快速搜索</span>
          <MeiKbd>⌘</MeiKbd><MeiKbd>K</MeiKbd>
        </div>
        <div class="flex items-center gap-2"><MeiKbd>⌘</MeiKbd><MeiKbd>⇧</MeiKbd><MeiKbd>P</MeiKbd></div>
        <MeiButton variant="secondary" size="small">保存 <MeiKbd class="ms-1">⌘S</MeiKbd></MeiButton>
      </div>
    </section>
  </div>
</template>
