<script setup lang="ts">
import { ref } from 'vue';
import { MeiButton, MeiIconButton, MeiInput, MeiLinkButton, MeiPopover, MeiPopoverFooter, MeiPopoverHeader, MeiPopoverTrigger, RiInformationLine, RiLink, toast } from '@mei/ui';

const link = ref('https://team.example/dashboard');
const email = ref('');
const open = ref(false);

// 表单：受控开关，提交后关上
const linkOpen = ref(false);
const url = ref('');
const text = ref('');
const added = ref('（还没添加）');
const addLink = () => {
  added.value = text.value || url.value || '（空）';
  toast('链接已添加', { duration: 1400 });
  linkOpen.value = false;
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">信息图标与箭头</h2>
      <!-- check-copy:ignore -->
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">行内名词旁边的小问号：<code class="font-mono">show-arrow</code> 画出指向触发器的箭头，默认在上边。</p>
      <div class="flex min-h-[300px] flex-wrap items-center justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <span class="text-body-medium text-text-secondary">净收入留存率</span>
        <MeiPopoverTrigger default-open>
          <MeiIconButton :icon="RiInformationLine" size="small" aria-label="关于净收入留存率" />
          <MeiPopover show-arrow placement="top" class="w-72">
            <MeiPopoverHeader
              title="净收入留存率"
              description="12 个月内从现有客户那里留存的收入，算上升级、扣除流失。超过 100% 说明客户基数在自然增长。"
            />
          </MeiPopover>
        </MeiPopoverTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">表单</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">弹层里放一个表单：回车提交，提交后关上。开关由这里持有（<code class="font-mono">v-model:open</code>）。</p>
      <div class="flex min-h-[300px] flex-wrap items-start justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8 pt-16">
        <MeiPopoverTrigger v-model:open="linkOpen">
          <MeiButton variant="secondary" :leading-icon="RiLink">添加链接</MeiButton>
          <MeiPopover placement="bottom start">
            <form class="flex flex-col gap-3" @submit.prevent="addLink">
              <MeiPopoverHeader title="添加链接" />
              <MeiInput v-model="url" label="网址" type="url" placeholder="https://" input-dir="ltr" auto-focus is-required />
              <MeiInput v-model="text" label="显示文字" placeholder="代替网址显示的文字" />
              <MeiPopoverFooter>
                <MeiButton variant="secondary" size="small" @click="linkOpen = false">取消</MeiButton>
                <MeiButton type="submit" size="small">添加链接</MeiButton>
              </MeiPopoverFooter>
            </form>
          </MeiPopover>
        </MeiPopoverTrigger>
        <p class="pt-1 text-caption-1-medium text-text-tertiary">最近添加：{{ added }}</p>
      </div>
    </section>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">带标题和操作</h2>
      <div class="flex min-h-[420px] flex-wrap items-start justify-center gap-24 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiPopoverTrigger default-open>
          <MeiButton variant="secondary">分享</MeiButton>
          <MeiPopover show-arrow>
            <template #default="{ close }">
              <MeiPopoverHeader title="分享仪表盘" description="拿到链接的任何人都可以查看。" />
              <MeiInput v-model="link" aria-label="链接" />
              <MeiPopoverFooter>
                <MeiButton variant="secondary" @click="close">取消</MeiButton>
                <MeiButton @click="close">复制链接</MeiButton>
              </MeiPopoverFooter>
            </template>
          </MeiPopover>
        </MeiPopoverTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">信息图标与位置</h2>
      <div class="flex min-h-[360px] flex-wrap items-center justify-center gap-24 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiPopoverTrigger default-open>
          <MeiLinkButton>这是什么？</MeiLinkButton>
          <MeiPopover show-arrow placement="right" aria-label="说明" class="w-[260px]">
            <p class="text-body-regular text-text-secondary">一段贴着触发器的简短说明，从离触发器最近的那个点展开。</p>
          </MeiPopover>
        </MeiPopoverTrigger>
        <MeiPopoverTrigger default-open>
          <MeiButton variant="secondary">顶部 · 起始侧</MeiButton>
          <MeiPopover show-arrow placement="top start" class="w-[260px]">
            <MeiPopoverHeader title="与起始边对齐" />
            <MeiPopoverFooter><MeiButton size="small" variant="secondary">关闭</MeiButton></MeiPopoverFooter>
          </MeiPopover>
        </MeiPopoverTrigger>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">受控</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiPopoverTrigger v-model:open="open">
          <MeiButton variant="secondary">点击切换</MeiButton>
          <MeiPopover>
            <MeiPopoverHeader title="邀请成员" description="他们会收到一封附带加入链接的邮件。" />
            <MeiInput v-model="email" type="email" placeholder="colleague@company.com" aria-label="邮箱" />
          </MeiPopover>
        </MeiPopoverTrigger>
      </div>
    </section>
  </div>
</template>
