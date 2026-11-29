<script setup lang="ts">
/**
 * 固定视口的预览窗口：用一个同源 iframe 承载演示，所以演示里的响应式断点和 100vh 布局都是真的按这个视口生效，
 * 而不是把容器挤窄。视口高度固定、内容在窗口里滚动——和真机一致，也不会因为内容跟着视口高度伸缩而来回抖动。
 */
defineProps<{ src: string; width: number; height: string; label: string }>();
</script>

<template>
  <div
    data-testid="demo-frame"
    class="mx-auto max-w-full rounded-3xl border border-border-button-default bg-background-primary-default p-3 shadow-xs"
    :style="{ maxWidth: `${width + 26}px` }"
  >
    <div class="mb-2 flex items-center justify-between px-1 text-caption-1-medium text-text-tertiary">
      <span>{{ label }}</span>
      <span class="font-mono">{{ width }}px</span>
    </div>
    <!-- 边框用 ring 画：真边框会把视口挤窄 2px，媒体查询就不准了 -->
    <iframe
      :src="src"
      :title="label"
      class="block max-w-full rounded-2xl bg-background-full ring-1 ring-separator-border"
      :style="{ width: `${width}px`, height }"
    />
  </div>
</template>
