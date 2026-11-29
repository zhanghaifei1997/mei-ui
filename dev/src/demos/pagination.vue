<script setup lang="ts">
import { ref } from 'vue';
import { MeiPagination } from '@mei/ui';

const page = ref(3);
const many = ref(1);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full">
          <MeiPagination :page="3" :total-pages="10" @change="() => {}" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控分页</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiPagination :page="page" :total-pages="10" @change="page = $event" />
        <span class="text-caption-1-medium text-text-tertiary">第 {{ page }} 页</span>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">页码溢出与紧凑模式</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-12 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[560px] flex-col items-center gap-2">
          <MeiPagination :page="many" :total-pages="24" @change="many = $event" />
          <span class="text-caption-1-medium text-text-tertiary">共 24 页，当前页前后各显示 1 个相邻页</span>
        </div>
        <div class="flex w-full max-w-[360px] flex-col items-center gap-2">
          <MeiPagination :page="12" :total-pages="24" :sibling-count="2" @change="() => {}" />
          <span class="text-caption-1-medium text-text-tertiary">窄于 420px：只剩图标按钮，不显示相邻页</span>
        </div>
      </div>
    </section>
  </div>
</template>
