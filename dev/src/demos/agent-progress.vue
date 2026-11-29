<script setup lang="ts">
import { ref } from 'vue';
import { MeiAgentProgress, MeiButton, RiRestartLine, toast } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 AgentProgress，未使用其源码。
// 每个实例在挂载时开始计时；换 key 即重新运行（真实使用时以对话轮次 id 作 key）。
const steps = ['读一遍需求', '列出要改的文件', '写组件', '跑类型检查', '整理回复'];
const run = ref(0);
const restart = () => {
  run.value += 1;
};
const collapsed = ref(true);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自动运行</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        步骤依次点亮：完成的划掉、进行中的套一圈并带流光、未开始的虚线圆点。全部完成后停顿一下再触发完成事件（finished）。
      </p>
      <div class="flex min-h-[240px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex flex-col items-center gap-4">
          <MeiAgentProgress :key="run" :steps="steps" :step-duration="1500" @finished="toast('全部完成（finished）')" />
          <MeiButton variant="secondary" :leading-icon="RiRestartLine" @click="restart">再跑一次</MeiButton>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">折叠与受控</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        右上角的小按钮把步骤收起；<code class="font-mono">v-model:collapsed</code> 可以由外面控制。下面这个从第 3 步开始，并且默认收起。
      </p>
      <div class="flex min-h-[200px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiAgentProgress v-model:collapsed="collapsed" :steps="steps" :start-step="2" :running="false" />
      </div>
    </section>
  </div>
</template>
