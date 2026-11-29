<script setup lang="ts">
import { ref } from 'vue';
import { MeiButton, MeiProgressBar, MeiProgressCircle } from '@mei/ui';

const value = ref(64);
const set = (next: number) => {
  value.value = next;
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[240px] flex-col gap-5">
          <MeiProgressBar label="上传中" :value="64" />
          <MeiProgressBar aria-label="正在准备导出" is-indeterminate />
          <div class="flex items-center gap-4">
            <MeiProgressCircle aria-label="上传" :value="25" />
            <MeiProgressCircle aria-label="上传" :value="70" />
            <MeiProgressCircle aria-label="同步中" is-indeterminate />
          </div>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[320px] flex-col gap-5">
          <MeiProgressBar aria-label="小" size="sm" :value="30" />
          <MeiProgressBar aria-label="中" size="md" :value="55" />
          <MeiProgressBar aria-label="大" size="lg" :value="80" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">进度环</h2>
      <div class="flex min-h-52 items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiProgressCircle aria-label="上传" size="sm" :value="64" />
        <MeiProgressCircle aria-label="上传" size="md" :value="64" />
        <MeiProgressCircle aria-label="上传" size="lg" :value="64" />
        <MeiProgressCircle aria-label="同步中" size="lg" is-indeterminate />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">数值标签</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[320px] flex-col gap-5">
          <MeiProgressBar label="新手引导" :value="3" :max-value="5" value-label="已完成 3 / 5 步" />
          <MeiProgressBar label="月度目标" :value="8420" :max-value="12000" :format-options="{ style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">数值变化</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex items-center gap-2">
          <MeiButton variant="secondary" size="small" @click="set(Math.max(0, value - 10))">−10</MeiButton>
          <MeiButton variant="secondary" size="small" @click="set(Math.min(100, value + 10))">+10</MeiButton>
        </div>
        <MeiProgressBar label="正在上传三季度报告.pdf" :value="value" description="每次数值变化，填充都会平滑过渡到新值。" class="w-full max-w-[320px]" />
      </div>
    </section>
  </div>
</template>
