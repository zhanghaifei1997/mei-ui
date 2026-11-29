<script setup lang="ts">
import { ref } from 'vue';
import { MeiButton, MeiDataTableExample } from '@mei/ui';
// 加载态 → 数据到达：行淡入
const loading = ref(true);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">默认</h2>
      <div class="flex min-h-52 flex-col justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <MeiDataTableExample />
        <p class="text-caption-1-medium text-text-tertiary">
          表格引擎（TanStack Table）负责排序、分页、行选择；价格 / 产品 / 区域 / 搜索先过滤数据。表头点击排序，行首勾选，底部切换标准 / 紧凑两种密度。
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">加载态</h2>
      <div class="flex min-h-52 flex-col justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <div class="flex items-center justify-end">
          <MeiButton variant="secondary" size="small" @click="loading = !loading">{{ loading ? '模拟数据到达' : '重新加载' }}</MeiButton>
        </div>
        <MeiDataTableExample :is-loading="loading" />
        <p class="text-caption-1-medium text-text-tertiary">
          加载中（is-loading）：表头保留，表体换成整页骨架行，占位块和真实内容一样大，数据到达时行淡入、分页恢复。
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">五行的裁切</h2>
      <div class="flex min-h-52 flex-col justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-6">
        <MeiDataTableExample :page-size="5" :show-size-toggle="false" />
        <p class="text-caption-1-medium text-text-tertiary">每页 5 行（page-size="5"）、隐藏条数切换（show-size-toggle="false"）：首页拼贴画里的五行裁切。</p>
      </div>
    </section>
  </div>
</template>
