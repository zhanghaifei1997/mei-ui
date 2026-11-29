<script setup lang="ts">
import { ref } from 'vue';
import { MeiAnnouncement, RiSparklingFill } from '@mei/ui';

const closed = ref(0);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">目录预览</h2>
      <div class="flex min-h-52 items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[260px]">
          <MeiAnnouncement title="两个新组件" description="轮播和一次性验证码输入，今天起可以通过命令行安装。" action-label="看看新内容" dismissible @close="closed += 1" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">变体</h2>
      <div class="flex min-h-52 flex-wrap items-start justify-center gap-6 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[236px]">
          <MeiAnnouncement :icon="RiSparklingFill" title="v2 有什么新内容" description="图表、命令菜单，以及全新的数据表格。" action-label="查看更新日志" />
        </div>
        <div class="w-full max-w-[236px]">
          <MeiAnnouncement title="一切就绪" description="你的工作区可以用了。" dismissible />
        </div>
        <div class="w-full max-w-[236px]">
          <MeiAnnouncement title="你的套餐还剩 2 个席位" action-label="升级" />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">入场动效</h2>
      <div class="flex min-h-52 flex-col items-center justify-center gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="w-full max-w-[236px]">
          <MeiAnnouncement :key="closed" title="请注意" description="这张卡片在挂载半秒后淡入、解除模糊并升到位。" :intro-delay="0.5" dismissible @close="closed += 1" />
        </div>
        <p class="text-caption-1-medium text-text-tertiary">关闭后点击下面的按钮重新入场 · 已关闭 {{ closed }} 次</p>
        <button
          class="rounded-2lg bg-background-tertiary-default px-3 py-2 text-body-medium text-text-secondary transition-colors duration-150 hover:bg-background-tertiary-hover"
          @click="closed += 1"
        >
          重播入场
        </button>
      </div>
    </section>
  </div>
</template>
