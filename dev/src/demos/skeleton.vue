<script setup lang="ts">
import { ref } from 'vue';
import { MeiAvatar, MeiSkeleton, MeiSkeletonText, MeiSwitch } from '@mei/ui';

const loaded = ref(false);

const rows = [
  { id: 1, nameWidth: 'w-24', statusWidth: 'w-16', priceWidth: 'w-14' },
  { id: 2, nameWidth: 'w-32', statusWidth: 'w-20', priceWidth: 'w-16' },
  { id: 3, nameWidth: 'w-20', statusWidth: 'w-16', priceWidth: 'w-14' },
];
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[240px] flex-col gap-3">
          <div class="flex items-center gap-3">
            <MeiSkeleton shape="circle" class="size-9 shrink-0" />
            <div class="flex flex-1 flex-col gap-1.5">
              <MeiSkeleton shape="text" class="h-3 w-28" />
              <MeiSkeleton shape="text" class="h-2.5 w-16" />
            </div>
          </div>
          <MeiSkeletonText :lines="2" line-class-name="h-3" />
          <MeiSkeleton class="h-16 w-full" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">加载为内容</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-5 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiSwitch v-model="loaded">内容已加载</MeiSwitch>
        <div class="flex flex-col gap-2" :aria-busy="!loaded">
          <MeiSkeleton shape="circle" :is-loaded="loaded" class="size-10">
            <MeiAvatar size="lg" initials="陈" color="blue" class="size-10" />
          </MeiSkeleton>
          <MeiSkeleton shape="text" :is-loaded="loaded">
            <span class="text-body-medium text-text-primary">陈美雅</span>
          </MeiSkeleton>
          <MeiSkeleton shape="text" :is-loaded="loaded">
            <p class="text-body-regular text-text-secondary">新的新手引导流程已经上线…</p>
          </MeiSkeleton>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">形状与文本</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex items-center gap-6">
          <MeiSkeleton shape="circle" class="size-12" />
          <MeiSkeleton class="size-12" />
          <MeiSkeleton shape="text" class="h-5 w-40" />
        </div>
        <MeiSkeletonText :lines="2" class="max-w-[280px]" />
        <MeiSkeletonText :lines="4" line-class-name="h-3" class="max-w-[280px]" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">在表格中</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[640px] flex-col divide-y divide-separator-border">
          <div v-for="row in rows" :key="row.id" class="grid grid-cols-[minmax(0,2fr)_1fr_1fr_1fr] items-center gap-4 py-3">
            <div class="flex items-center gap-2">
              <MeiSkeleton class="size-4 rounded-sm" />
              <MeiSkeleton shape="circle" class="size-6" />
              <MeiSkeleton shape="text" class="h-3.5" :class="row.nameWidth" />
            </div>
            <MeiSkeleton class="h-[38px] w-[142px] rounded-2lg" />
            <MeiSkeleton class="h-6 rounded-md" :class="row.statusWidth" />
            <div class="flex items-center gap-2">
              <MeiSkeleton shape="text" class="h-3.5 w-[88px]" />
              <MeiSkeleton class="h-7 rounded-md" :class="row.priceWidth" />
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
