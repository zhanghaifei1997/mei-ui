<script setup lang="ts">
import { MeiButton, MeiSpinner, MeiSpinnerGlyph } from '@mei/ui';

const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSpinner v-for="size in sizes" :key="size" :size="size" :aria-label="`加载中（${size}）`" />
        <MeiSpinner :track="false" aria-label="加载中，无轨道" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">颜色</h2>
      <!-- check-copy:ignore -->
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">光用的是 <code class="font-mono">currentColor</code>：放在什么颜色的文字里就是什么颜色。<code class="font-mono">:track="false"</code> 只留光，不画轨道。</p>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSpinner size="lg" aria-label="加载中，强调色" />
        <MeiSpinner size="lg" class="text-text-secondary" aria-label="加载中，次要色" />
        <span class="inline-flex items-center justify-center rounded-2lg bg-accent-500 p-3"><MeiSpinner size="lg" class="text-white" aria-label="加载中，在主色底上" /></span>
        <MeiSpinner size="lg" :track="false" aria-label="加载中，无轨道" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">在按钮里</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiButton aria-busy="true" :leading-icon="MeiSpinnerGlyph">保存中…</MeiButton>
        <MeiButton variant="secondary" aria-busy="true" :leading-icon="MeiSpinnerGlyph">加载中…</MeiButton>
        <span class="inline-flex items-center gap-1.5 text-body-medium text-text-secondary"><MeiSpinner size="xs" aria-hidden="true" /> 同步中…</span>
      </div>
    </section>
  </div>
</template>
