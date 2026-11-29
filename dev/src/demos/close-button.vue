<script setup lang="ts">
import { ref } from 'vue';
import { MeiCloseButton, MeiLinkButton, type CloseButtonSize } from '@mei/ui';

type Size = CloseButtonSize;
const SIZES: { id: Size; label: string; spec: string }[] = [
  { id: '2xs', label: '超小', spec: '16px · 线宽 1.6px' },
  { id: 'xs', label: '特小', spec: '20px · 线宽 2px' },
  { id: 'sm', label: '小', spec: '24px · 线宽 2px' },
  { id: 'md', label: '中', spec: '32px · 线宽 2.5px' },
];

const modalOpen = ref(true);
const dismissed = ref('');
</script>

<template>
  <div class="flex flex-col gap-8">
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-end justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div v-for="size in SIZES" :key="size.id" class="flex flex-col items-center gap-3">
          <MeiCloseButton :size="size.id" aria-label="关闭" />
          <div class="flex flex-col items-center gap-0.5">
            <span class="text-body-regular text-text-tertiary">{{ size.label }}</span>
            <span class="text-caption-1-medium text-text-tertiary">{{ size.spec }}</span>
          </div>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">在模态标题中</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div v-if="modalOpen" class="w-full max-w-[360px] overflow-hidden rounded-2xl border border-border-button-default bg-background-primary-default shadow-xs">
          <header class="flex items-center justify-between p-4">
            <p class="text-body-medium text-text-primary">模态框标题</p>
            <MeiCloseButton size="md" aria-label="关闭模态框" @click="modalOpen = false" />
          </header>
          <p class="border-t border-separator-border p-4 pt-3 text-body-regular text-text-secondary">32px 的关闭按钮放在标题栏末尾的角落。</p>
        </div>
        <MeiLinkButton v-else @click="modalOpen = true">重新打开面板</MeiLinkButton>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">在公告与提示条中</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- xs：公告的角落 -->
        <div v-if="dismissed !== 'announcement'" class="flex w-full max-w-[520px] items-center justify-between gap-4 rounded-2lg bg-background-secondary-default py-2 ps-4 pe-1.5">
          <p class="text-body-medium text-text-primary">本周日 02:00 起进行计划维护。</p>
          <MeiCloseButton size="xs" aria-label="关闭公告" @click="dismissed = 'announcement'" />
        </div>
        <!-- 2xs：紧凑的浮动表面 -->
        <div v-if="dismissed !== 'toast'" class="flex w-full max-w-[520px] items-center justify-between gap-4 rounded-2lg bg-background-tertiary-default py-1.5 ps-4 pe-1">
          <p class="text-caption-1-medium text-text-secondary">已复制到剪贴板</p>
          <MeiCloseButton size="2xs" aria-label="关闭提示" @click="dismissed = 'toast'" />
        </div>
        <MeiLinkButton v-if="dismissed" size="xs" variant="secondary" @click="dismissed = ''">全部恢复</MeiLinkButton>
      </div>
    </section>
  </div>
</template>
