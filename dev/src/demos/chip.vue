<script setup lang="ts">
import { MeiChip, MeiCounter, MeiKbd, MeiStatusDot } from '@mei/ui';

const chips = [
  { color: 'lime', label: '已完成', variant: 'bold' },
  { color: 'yellow', label: '等待中', variant: 'subtle' },
  { color: 'purple', label: '+14.8%', variant: 'bold' },
  { color: 'cyan', label: '已确认', variant: 'caption' },
  { color: 'rose', label: '已失败', variant: 'bold' },
  { color: 'blue', label: '审核中', variant: 'subtle' },
  { color: 'gray', label: 'v2.4.0', variant: 'caption' },
  { color: 'neutral', label: '草稿', variant: 'bold' },
  { color: 'lime', label: '已上线', variant: 'subtle' },
  { color: 'rose', label: '-3.2%', variant: 'caption' },
  { color: 'purple', label: '公测', variant: 'bold' },
  { color: 'soft', label: '已归档', variant: 'subtle' },
  { color: 'orange', label: '待处理', variant: 'bold' },
] as const;
const colors = [
  { id: 'lime', label: '青柠色' },
  { id: 'rose', label: '玫红色' },
  { id: 'yellow', label: '黄色' },
  { id: 'cyan', label: '青色' },
  { id: 'blue', label: '蓝色' },
  { id: 'purple', label: '紫色' },
  { id: 'neutral', label: '中性' },
  { id: 'gray', label: '灰色' },
  { id: 'soft', label: '柔和' },
  { id: 'orange', label: '橘色' },
] as const;
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">状态与增量</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-1.5 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiChip v-for="chip in chips" :key="chip.label + chip.color" :color="chip.color" :variant="chip.variant">{{ chip.label }}</MeiChip>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">全部颜色 × 三种强调</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-3 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-wrap items-center justify-center gap-1.5"><MeiChip v-for="color in colors" :key="color.id" :color="color.id" variant="bold">{{ color.label }}</MeiChip></div>
        <div class="flex flex-wrap items-center justify-center gap-1.5"><MeiChip v-for="color in colors" :key="color.id" :color="color.id" variant="subtle">{{ color.label }}</MeiChip></div>
        <div class="flex flex-wrap items-center justify-center gap-1.5"><MeiChip v-for="color in colors" :key="color.id" :color="color.id" variant="caption">{{ color.label }}</MeiChip></div>
      </div>
    </section>
  </div>
</template>
