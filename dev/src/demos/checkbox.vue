<script setup lang="ts">
import { ref } from 'vue';
import { MeiCheckbox, MeiCheckboxCard } from '@mei/ui';

const terms = ref(false);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-12 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col gap-3">
          <MeiCheckbox default-selected>已选中</MeiCheckbox>
          <MeiCheckbox>未选中</MeiCheckbox>
          <MeiCheckbox is-indeterminate>半选</MeiCheckbox>
        </div>
        <div class="flex flex-col gap-3">
          <MeiCheckbox default-selected is-disabled>禁用</MeiCheckbox>
          <MeiCheckbox is-indeterminate is-disabled>禁用且半选</MeiCheckbox>
          <MeiCheckbox v-model="terms" is-required>同意条款（{{ terms ? '已勾选' : '未勾选' }}）</MeiCheckbox>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col gap-3">
          <MeiCheckbox size="md" default-selected>中 16px</MeiCheckbox>
          <MeiCheckbox size="md">中，未选中</MeiCheckbox>
        </div>
        <div class="flex flex-col gap-3">
          <MeiCheckbox size="sm" default-selected>小 14px</MeiCheckbox>
          <MeiCheckbox size="sm">小，未选中</MeiCheckbox>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">标签和控制</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-12 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col gap-3">
          <MeiCheckbox default-selected>记住我</MeiCheckbox>
          <MeiCheckbox>接收产品动态</MeiCheckbox>
        </div>
        <MeiCheckbox is-read-only default-selected>只读</MeiCheckbox>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">卡片</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[320px] flex-col gap-3">
          <MeiCheckboxCard title="项目标题" description="这一项留给你勾选。" />
          <MeiCheckboxCard default-selected title="项目标题" description="这一项留给你勾选。" />
          <MeiCheckboxCard title="没有描述" />
        </div>
      </div>
    </section>
  </div>
</template>
