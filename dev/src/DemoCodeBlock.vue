<script setup lang="ts">
import { computed } from 'vue';
import { RiFileCopyLine, toast } from '@mei/ui';

/** 代码视图里的一段代码：标题行 + 带行号的等宽文本 + 单独的复制按钮 */
const props = defineProps<{
  title: string;
  code: string;
  /** 序号（从 1 开始）；不传则不显示 */
  index?: number;
  /** 标题后面的补充说明 */
  note?: string;
  /** 嵌在别的卡片里：去掉自己的边框和圆角 */
  flat?: boolean;
}>();

const lines = computed(() => props.code.replace(/\n$/, '').split('\n'));

const copy = async () => {
  try {
    await navigator.clipboard.writeText(props.code);
    toast(`已复制「${props.title}」`, { duration: 1400 });
  } catch {
    toast('复制失败：浏览器没有授予剪贴板权限', { duration: 1600 });
  }
};
</script>

<template>
  <section
    class="overflow-hidden bg-background-primary-default"
    :class="flat ? undefined : 'rounded-2xl border border-border-button-default'"
  >
    <header class="flex items-center justify-between gap-3 border-b border-separator-border py-2 ps-4 pe-2">
      <div class="flex min-w-0 items-center gap-3">
        <span v-if="index !== undefined" class="shrink-0 text-caption-1-semibold text-text-tertiary" aria-hidden="true">{{ String(index).padStart(2, '0') }}</span>
        <h3 class="truncate text-body-medium text-text-primary">{{ title }}</h3>
        <span v-if="note" class="shrink-0 rounded-md bg-background-secondary-default px-1.5 py-0.5 text-caption-1-medium text-text-tertiary">{{ note }}</span>
        <span class="shrink-0 text-caption-1-medium text-text-tertiary" aria-hidden="true">{{ lines.length }} 行</span>
      </div>
      <button
        type="button"
        class="flex shrink-0 cursor-pointer items-center gap-1 rounded-xl px-2 py-1 text-caption-1-medium text-text-secondary transition-colors duration-150 hover:bg-background-primary-hover hover:text-text-primary"
        :aria-label="`复制「${title}」的代码`"
        @click="copy"
      >
        <RiFileCopyLine class="size-4" aria-hidden="true" />
        复制
      </button>
    </header>
    <pre class="overflow-x-auto p-4 font-mono text-[13px] leading-5 text-text-primary"><code><span v-for="(line, number) in lines" :key="number" class="block"><span class="me-4 inline-block w-6 select-none text-right text-text-quaternary" aria-hidden="true">{{ number + 1 }}</span>{{ line }}</span></code></pre>
  </section>
</template>
