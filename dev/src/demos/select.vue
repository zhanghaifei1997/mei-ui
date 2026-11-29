<script setup lang="ts">
import { ref } from 'vue';
import { MeiButton, MeiSelect, MeiSelectItem, MeiStatusDot } from '@mei/ui';

const framework = ref('react');
const status = ref('in-progress');
const size = ref<'sm' | 'md'>('md');
const years = Array.from({ length: 12 }, (_, index) => String(2015 + index));
const year = ref('2026');
// 受控打开：一开始就打开（截图能看到），下面的「切换」按钮切换它
const isOpen = ref(true);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础</h2>
      <div class="flex min-h-[320px] flex-wrap items-start justify-center gap-16 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-16">
        <div class="w-[168px]">
          <MeiSelect v-model="framework" aria-label="框架" placeholder="选择框架" default-open>
            <MeiSelectItem id="react">React</MeiSelectItem>
            <MeiSelectItem id="vue">Vue</MeiSelectItem>
            <!-- check-copy:ignore -->
            <MeiSelectItem id="svelte">Svelte</MeiSelectItem>
          </MeiSelect>
        </div>
        <div class="w-[200px]">
          <MeiSelect v-model="status" label="状态" default-open>
            <MeiSelectItem id="in-progress"><MeiStatusDot color="yellow" /> 进行中</MeiSelectItem>
            <MeiSelectItem id="done"><MeiStatusDot color="green" /> 已完成</MeiSelectItem>
            <MeiSelectItem id="in-review"><MeiStatusDot color="indigo" /> 评审中</MeiSelectItem>
          </MeiSelect>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸与密度</h2>
      <div class="flex min-h-[300px] flex-wrap items-start justify-center gap-16 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-16">
        <div class="w-[150px]">
          <MeiSelect v-model="size" size="sm" aria-label="尺寸" default-open>
            <MeiSelectItem id="sm">小</MeiSelectItem>
            <MeiSelectItem id="md">中</MeiSelectItem>
          </MeiSelect>
        </div>
        <div class="w-[220px]">
          <MeiSelect model-value="comfortable" variant="comfortable" aria-label="密度" default-open>
            <MeiSelectItem id="compact">紧凑</MeiSelectItem>
            <MeiSelectItem id="comfortable">舒适</MeiSelectItem>
          </MeiSelect>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">长列表与禁用</h2>
      <div class="flex min-h-[340px] flex-wrap items-start justify-center gap-16 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-16">
        <div class="w-[140px]">
          <MeiSelect v-model="year" aria-label="年份" default-open>
            <MeiSelectItem v-for="item in years" :key="item" :id="item">{{ item }}</MeiSelectItem>
          </MeiSelect>
        </div>
        <div class="w-[180px]">
          <MeiSelect v-model:open="isOpen" aria-label="套餐">
            <MeiSelectItem id="starter">入门版</MeiSelectItem>
            <MeiSelectItem id="pro" is-disabled>专业版（暂不可用）</MeiSelectItem>
            <MeiSelectItem id="enterprise">企业版</MeiSelectItem>
          </MeiSelect>
          <div class="mt-3 flex gap-2"><MeiButton size="xs" variant="secondary" @click="isOpen = !isOpen">切换</MeiButton></div>
        </div>
      </div>
    </section>
  </div>
</template>
