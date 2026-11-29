<script setup lang="ts">
import { ref } from 'vue';
import { MeiSleepScoreCard } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 SleepScoreCard，未使用其源码。
const range = ref('w2');
const hovered = ref<number | null>(null);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整卡</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">一个环分成几段，每段占它能拿到的分数，再按实际得分填满；中间是总分，标题旁是评级。悬停某一行，对应的那段高亮。</p>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[480px]"><MeiSleepScoreCard v-model:range="range" @hover="(index) => (hovered = index)" /></div>
        <p class="max-w-[240px] text-caption-1-regular text-text-tertiary">周 {{ range }} · 悬停第 {{ hovered === null ? '（无）' : hovered }} 行</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自己的度量和评级</h2>
      <div class="flex flex-wrap items-start gap-6">
        <div class="w-full max-w-[480px]">
          <MeiSleepScoreCard
            title="恢复"
            range="昨晚"
            :grade="(total) => `${total} / 40`"
            :metrics="[
              { label: '静息心率', detail: '54 bpm', score: 17, max: 20, color: 'chart-7' },
              { label: '心率变异性', detail: '62 ms', score: 13, max: 20, color: 'chart-8' },
            ]"
          />
        </div>
      </div>
    </section>
  </div>
</template>
