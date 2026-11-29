<script setup lang="ts">
import { computed } from 'vue';
import { RiArrowDownSLine } from '@mei/ui';
import DemoCodeBlock from './DemoCodeBlock.vue';
import type { DemoSource } from './demo-source';

/** 一页演示的代码视图：脚本书写在一块可折叠的 <details> 里，模板按小节逐块列出 */
const props = defineProps<{ source: DemoSource }>();

const scriptLines = computed(() => (props.source.script ? props.source.script.split('\n').length : 0));
</script>

<template>
  <div class="flex flex-col gap-4">
    <template v-if="source.split">
      <details v-if="source.script" class="group overflow-hidden rounded-2xl border border-border-button-default bg-background-primary-default">
        <summary class="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-body-medium text-text-secondary select-none [&::-webkit-details-marker]:hidden">
          <span class="text-body-medium text-text-primary">脚本：导入、状态与数据</span>
          <span class="text-caption-1-medium text-text-tertiary">{{ scriptLines }} 行</span>
          <RiArrowDownSLine class="ms-auto size-4 text-text-tertiary transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div class="border-t border-separator-border">
          <DemoCodeBlock title="脚本源码" :code="source.script" flat />
        </div>
      </details>

      <DemoCodeBlock
        v-for="(section, index) in source.sections"
        :key="index"
        :index="index + 1"
        :title="section.title"
        :code="section.code"
        :note="section.repeats ? '循环小节' : undefined"
      />
      <DemoCodeBlock v-if="source.style" title="样式" :code="source.style" />
    </template>

    <!-- 整页模板没有小节可切：直接给整页源码 -->
    <DemoCodeBlock v-else title="整页源码" :code="source.raw" />
  </div>
</template>
