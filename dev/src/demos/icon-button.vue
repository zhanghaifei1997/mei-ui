<script setup lang="ts">
import {
  MeiIconButton,
  MeiIconLinkButton,
  RiDeleteBinLine,
  RiEditLine,
  RiMoreLine,
  RiNotification3Line,
  toast,
} from '@mei/ui';

const SIZES = [
  { id: 'medium', label: '中', spec: '36px · 20px 图标' },
  { id: 'small', label: '小', spec: '32px · 16px 图标' },
] as const;
</script>

<template>
  <div class="flex flex-col gap-8">
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">行操作</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiIconButton :icon="RiNotification3Line" aria-label="通知" @click="toast('已打开通知', { duration: 1400 })" />
        <MeiIconButton :icon="RiEditLine" aria-label="编辑" @click="toast('已点击「编辑」', { duration: 1400 })" />
        <MeiIconButton :icon="RiMoreLine" aria-label="更多" @click="toast('已点击「更多」', { duration: 1400 })" />
        <MeiIconButton :icon="RiDeleteBinLine" aria-label="删除" @click="toast('已点击「删除」', { duration: 1400 })" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸和状态</h2>
      <div class="flex min-h-52 flex-wrap items-end justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div v-for="size in SIZES" :key="size.id" class="flex flex-col items-center gap-3">
          <MeiIconButton :icon="RiEditLine" :size="size.id" aria-label="编辑" />
          <div class="flex flex-col items-center gap-0.5">
            <span class="text-body-regular text-text-tertiary">{{ size.label }}</span>
            <span class="text-caption-1-medium text-text-tertiary">{{ size.spec }}</span>
          </div>
        </div>
        <div class="flex flex-col items-center gap-3">
          <MeiIconButton :icon="RiEditLine" aria-label="编辑" disabled />
          <div class="flex flex-col items-center gap-0.5">
            <span class="text-body-regular text-text-tertiary">禁用</span>
            <span class="text-caption-1-medium text-text-tertiary">不透明度 60%，无阴影</span>
          </div>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">作为链接</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiIconLinkButton href="#/icon-button" :icon="RiNotification3Line" aria-label="打开通知" />
        <MeiIconLinkButton href="#/icon-button" :icon="RiEditLine" size="small" aria-label="打开编辑器" />
      </div>
    </section>
  </div>
</template>
