<script setup lang="ts">
import { ref } from 'vue';
import { MeiRadio, MeiRadioCard, MeiRadioDot, MeiRadioGroup } from '@mei/ui';

const frequency = ref('weekly');
const plan = ref('pro');
const model = ref('balanced');
// 菜单行里显示中文，值仍是英文 id
const MODES = [
  { id: 'speed', label: '快速' },
  { id: 'balanced', label: '均衡' },
  { id: 'quality', label: '质量' },
];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-12 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiRadioGroup v-model="frequency" aria-label="频率" class="gap-3">
          <MeiRadio value="weekly">每周</MeiRadio>
          <MeiRadio value="monthly">每月</MeiRadio>
          <MeiRadio value="yearly">每年</MeiRadio>
        </MeiRadioGroup>
        <MeiRadioGroup v-model="model" aria-label="模型" class="gap-2">
          <MeiRadio value="fast" size="sm">快速</MeiRadio>
          <MeiRadio value="balanced" size="sm">均衡</MeiRadio>
          <MeiRadio value="deep" size="sm" disabled>深度推理（禁用）</MeiRadio>
        </MeiRadioGroup>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">单选卡</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiRadioGroup v-model="plan" aria-label="套餐" class="w-full max-w-[380px]">
          <MeiRadioCard value="starter" title="入门版" description="适合个人项目和试验。" />
          <MeiRadioCard value="pro" title="专业版" description="适合需要更多的成长型团队。" />
          <MeiRadioCard value="enterprise" title="企业版" description="自定义额度与专属支持。" is-disabled />
        </MeiRadioGroup>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">在菜单行中</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col gap-1 rounded-2lg border border-border-button-default p-1.5">
          <button v-for="mode in MODES" :key="mode.id" class="flex items-center justify-between gap-6 rounded-xl px-2.5 py-1.5 text-body-medium text-text-primary" @click="model = mode.id">
            <span class="truncate">{{ mode.label }}</span>
            <MeiRadioDot :selected="model === mode.id" />
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
