<script setup lang="ts">
import { ref } from 'vue';
import { MeiStarterSignupPage, toast } from '@mei/ui';

// 移植自 BoardUI 免费层的 app/signup/page.tsx（MIT）：分栏布局，表单旁边是会轮播的七张图。
const last = ref('（尚未提交）');
const onSubmit = (data: FormData) => {
  last.value = JSON.stringify(Object.fromEntries(data));
};
const onProvider = (name: string) => {
  toast(`第三方注册：${name}`, { duration: 1200 });
};
</script>

<template>
  <div>
    <MeiStarterSignupPage contained base="/starter" switch-href="#/starter-login" @submit="onSubmit" @provider="onProvider" />
    <p class="mt-2 text-caption-1-medium text-text-tertiary">提交：{{ last }} · md 以下只剩表单，图片收起</p>
  </div>
</template>
