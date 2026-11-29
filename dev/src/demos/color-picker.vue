<script setup lang="ts">
import { ref } from 'vue';
import { MeiColorPicker, MeiColorWell, MeiDirectionProvider } from '@mei/ui';

const color = ref('#3b82f6');
const brand = ref('#22c55e');
const accent = ref('#f97316');
const label = ref('#a855f7');
const presets = ['#3b82f6', '#22c55e', '#f97316', '#ef4444', '#a855f7', '#14b8a6', '#64748b'];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">基础</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-center gap-3">
          <MeiColorPicker v-model="color" />
          <span class="font-mono text-caption-1-medium text-text-tertiary">{{ color }}</span>
        </div>
        <div class="flex flex-col items-center gap-3">
          <MeiColorPicker v-model="brand" default-value="#22c55e" />
          <span class="font-mono text-caption-1-medium text-text-tertiary">{{ brand }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">透明度与预设</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-center gap-3">
          <MeiColorPicker v-model="accent" show-alpha :swatches="presets" />
          <span class="font-mono text-caption-1-medium text-text-tertiary">{{ accent }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">颜色井</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiColorWell v-model="brand" aria-label="品牌色" />
        <MeiColorWell v-model="label" aria-label="标签色" placement="bottom end" show-alpha :swatches="presets" />
        <MeiColorWell v-model="accent" aria-label="强调色" well-class-name="size-6" />
        <MeiColorWell v-model="color" aria-label="大尺寸颜色" well-class-name="size-10" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从右向左</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDirectionProvider locale="ar">
          <MeiColorPicker v-model="color" show-alpha :swatches="presets" />
        </MeiDirectionProvider>
      </div>
    </section>
  </div>
</template>
