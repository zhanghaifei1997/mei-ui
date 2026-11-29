<script setup lang="ts">
import { toast } from '@mei/ui';
import { MeiLinkButton, RiArrowRightLine, RiDownloadLine, RiExternalLinkLine } from '@mei/ui';

const download = () => toast('开始下载报告', { duration: 1400 });
</script>

<template>
  <div class="flex flex-col gap-8">
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiLinkButton>了解更多</MeiLinkButton>
        <MeiLinkButton variant="secondary">忽略</MeiLinkButton>
        <MeiLinkButton disabled>禁用</MeiLinkButton>
        <MeiLinkButton variant="secondary" href="#/link-button">次要链接</MeiLinkButton>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">图标和尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- 图标按各自尺寸的比例渲染——直接传 Remix 图标组件 -->
        <MeiLinkButton href="#/link-button" :trailing-icon="RiExternalLinkLine">查看更新日志</MeiLinkButton>
        <MeiLinkButton size="small" :leading-icon="RiDownloadLine" @click="download">下载报告</MeiLinkButton>
        <MeiLinkButton size="xs" variant="secondary" :trailing-icon="RiArrowRightLine">查看全部</MeiLinkButton>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">并排对比三种尺寸</h2>
      <div class="flex min-h-52 flex-wrap items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiLinkButton :trailing-icon="RiArrowRightLine">中 · 20px 图标</MeiLinkButton>
        <MeiLinkButton size="small" :trailing-icon="RiArrowRightLine">小 · 18px 图标</MeiLinkButton>
        <MeiLinkButton size="xs" :trailing-icon="RiArrowRightLine">超小 · 14px 图标</MeiLinkButton>
      </div>
    </section>
  </div>
</template>
