<script setup lang="ts">
import { ref } from 'vue';
import { MeiDirectionProvider, MeiSearchField } from '@mei/ui';

const query = ref('');
const submitted = ref('—');
const cleared = ref(0);
const rtl = ref('');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">形状和尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[240px]"><MeiSearchField label="胶囊形" placeholder="搜索" /></div>
        <div class="w-full max-w-[240px]"><MeiSearchField label="圆角形" shape="rounded" placeholder="搜索" /></div>
        <div class="w-full max-w-[240px]"><MeiSearchField label="胶囊形 · 小" size="small" placeholder="搜索" /></div>
        <div class="w-full max-w-[240px]"><MeiSearchField label="圆角形 · 小" size="small" shape="rounded" placeholder="搜索" /></div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">加载中</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[280px]">
          <MeiSearchField v-model="query" label="帮助中心" placeholder="搜索文章" :is-loading="query.length > 0" hint="输入时图标会变成加载动画。" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">键盘与事件</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[320px]">
          <MeiSearchField
            model-value=""
            placeholder="按 Enter 或 Esc 键试试"
            aria-label="键盘演示"
            @submit="submitted = $event"
            @clear="cleared += 1"
          />
        </div>
        <p class="text-caption-1-medium text-text-tertiary">
          按 Enter 提交：{{ submitted }} · 按 Esc 或点清除按钮，已清空 {{ cleared }} 次
        </p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">状态</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[240px]"><MeiSearchField label="必填" placeholder="搜索" is-required /></div>
        <div class="w-full max-w-[240px]"><MeiSearchField label="无效" placeholder="搜索" is-invalid default-value="x" hint="试试更长的关键词。" /></div>
        <div class="w-full max-w-[240px]"><MeiSearchField label="禁用" placeholder="搜索" is-disabled /></div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">从右向左</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[280px]">
          <MeiDirectionProvider locale="ar">
            <MeiSearchField v-model="rtl" label="البحث في الفريق" placeholder="ابحث بالاسم أو الدور" clear-label="مسح البحث" default-value="أحمد" />
          </MeiDirectionProvider>
        </div>
      </div>
    </section>
  </div>
</template>
