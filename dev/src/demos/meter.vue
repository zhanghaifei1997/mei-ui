<script setup lang="ts">
import { computed, ref } from 'vue';
import { MeiButton, MeiMeter } from '@mei/ui';

const used = ref(60);
const toneFor = (percent: number): 'accent' | 'success' | 'warning' | 'error' => (percent >= 90 ? 'error' : percent >= 75 ? 'warning' : 'accent');
const tone = computed(() => toneFor(used.value));
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[240px] flex-col gap-4">
          <MeiMeter label="存储空间" :value="72" />
          <MeiMeter label="席位" :value="84" tone="warning" />
          <MeiMeter label="API 请求" :value="96" tone="error" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">色调</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[320px] flex-col gap-4">
          <MeiMeter label="强调" :value="40" />
          <MeiMeter label="成功" :value="55" tone="success" />
          <MeiMeter label="警告" :value="78" tone="warning" />
          <MeiMeter label="错误" :value="94" tone="error" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">阈值</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex items-center gap-2">
          <MeiButton variant="secondary" size="small" @click="used = Math.max(0, used - 10)">−10</MeiButton>
          <MeiButton variant="secondary" size="small" @click="used = Math.min(100, used + 10)">+10</MeiButton>
        </div>
        <MeiMeter label="存储空间" :value="used" :tone="tone" description="达到 75% 变为琥珀色，达到 90% 变为红色。" class="w-full max-w-[320px]" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自定义数值</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[320px] flex-col gap-4">
          <MeiMeter label="席位" :value="19" :max-value="20" tone="warning" />
          <MeiMeter label="存储空间" :value="72" value-label="7.2 / 10 GB" />
          <MeiMeter :value="64" aria-label="配额" size="lg" />
        </div>
      </div>
    </section>
  </div>
</template>
