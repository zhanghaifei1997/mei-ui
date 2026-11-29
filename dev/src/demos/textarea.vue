<script setup lang="ts">
import { ref } from 'vue';
import { MeiTextarea } from '@mei/ui';

// 目录页的卡片：自动增长的备注框
const note = ref('周五前把发布说明发出去。');
const bio = ref('');
const short = ref('');
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[230px]">
          <MeiTextarea v-model="note" aria-label="备注" placeholder="写点备注" auto-resize :rows="2" :max-rows="4" :max-length="120" show-count />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[280px]">
          <MeiTextarea v-model="bio" label="个人简介" placeholder="介绍一下你自己" />
        </div>
        <div class="w-full max-w-[280px]">
          <MeiTextarea v-model="short" label="备注" size="small" placeholder="还有什么要补充的？" :rows="2" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自动调整大小</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[320px]">
          <MeiTextarea label="随内容增高" placeholder="一直输入，文本框会一行一行变高" auto-resize :rows="3" :max-rows="6" />
        </div>
        <div class="w-full max-w-[320px]">
          <MeiTextarea label="没有原生拖拽角标" placeholder="固定三行，超出后滚动" resize="none" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">字符数</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[320px]">
          <MeiTextarea label="帖子" placeholder="在想什么？" :max-length="280" show-count hint="计数和浏览器自带的字数上限是一致的。" />
        </div>
        <div class="w-full max-w-[320px]">
          <MeiTextarea label="反馈" placeholder="这里没有字数上限" show-count />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">状态</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[280px]">
          <MeiTextarea label="必填" placeholder="表单里必须有这一项" is-required />
        </div>
        <div class="w-full max-w-[280px]">
          <MeiTextarea label="原因" placeholder="为什么要取消？" is-invalid default-value="太贵了。" hint="至少写一句话，我们才能帮到你。" />
        </div>
        <div class="w-full max-w-[280px]">
          <MeiTextarea label="禁用" placeholder="由管理员统一管理" is-disabled default-value="已按制度锁定。" />
        </div>
      </div>
    </section>
  </div>
</template>
