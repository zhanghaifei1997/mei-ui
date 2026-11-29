<script setup lang="ts">
import { ref } from 'vue';
import { MeiSegmentedControl, MeiSegmentedControlItem } from '@mei/ui';

const period = ref<string | number>('weekly');
const plain = ref<string | number>('month');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSegmentedControl :default-selected-keys="['weekly']" aria-label="周期">
          <MeiSegmentedControlItem id="weekly">每周</MeiSegmentedControlItem>
          <MeiSegmentedControlItem id="monthly">每月</MeiSegmentedControlItem>
          <MeiSegmentedControlItem id="yearly">每年</MeiSegmentedControlItem>
        </MeiSegmentedControl>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控选择</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSegmentedControl v-model="period" aria-label="周期">
          <MeiSegmentedControlItem id="weekly">每周</MeiSegmentedControlItem>
          <MeiSegmentedControlItem id="monthly">每月</MeiSegmentedControlItem>
          <MeiSegmentedControlItem id="yearly">每年</MeiSegmentedControlItem>
        </MeiSegmentedControl>
        <span class="text-caption-1-medium text-text-tertiary">当前：{{ period }}</span>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体与状态</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-12 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-start gap-3">
          <span class="text-caption-1-medium text-text-tertiary">朴素</span>
          <MeiSegmentedControl v-model="plain" variant="plain" aria-label="范围">
            <MeiSegmentedControlItem id="week">周</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="month">月</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="quarter">季度</MeiSegmentedControlItem>
          </MeiSegmentedControl>
        </div>
        <div class="flex flex-col items-start gap-3">
          <span class="text-caption-1-medium text-text-tertiary">禁用</span>
          <MeiSegmentedControl default-selected-keys="monthly" is-disabled aria-label="周期">
            <MeiSegmentedControlItem id="weekly">每周</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="monthly">每月</MeiSegmentedControlItem>
          </MeiSegmentedControl>
        </div>
        <div class="flex flex-col items-start gap-3">
          <span class="text-caption-1-medium text-text-tertiary">单项禁用</span>
          <MeiSegmentedControl default-selected-keys="weekly" aria-label="周期">
            <MeiSegmentedControlItem id="weekly">每周</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="monthly">每月</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="yearly" is-disabled>每年</MeiSegmentedControlItem>
          </MeiSegmentedControl>
        </div>
      </div>
    </section>
  </div>
</template>
