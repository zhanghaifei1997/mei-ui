<script setup lang="ts">
import { ref } from 'vue';
import {
  MeiAgentThinking,
  MeiButton,
  MeiTaskList,
  RiBracesLine,
  RiCodeSLine,
  RiRestartLine,
  RiSearchLine,
  RiSettings3Line,
  type AgentTask,
} from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 TaskList，未使用其源码。
const tasks: AgentTask[] = [
  {
    label: '找到主题生效的地方',
    icon: RiSearchLine,
    steps: [
      { label: '搜索', chips: [{ label: 'use-theme.ts', icon: RiBracesLine }] },
      { label: '翻看 18 个文件' },
      { label: '打开', chips: [{ label: 'theme-provider.tsx', icon: RiCodeSLine }] },
    ],
  },
  {
    label: '接上切换开关',
    icon: RiSettings3Line,
    steps: [
      { label: '新增', chips: [{ label: 'theme-toggle.tsx', icon: RiCodeSLine }] },
      { label: '挂到', chips: [{ label: 'app-shell.tsx', icon: RiBracesLine }] },
      { label: '类型检查通过，0 个错误' },
    ],
  },
];

// 换 key 即重新运行；真实使用时以对话轮次 id 作 key，并在 onComplete 里接上回答
const run = ref(0);
const mode = ref<'none' | 'each' | 'all'>('each');
const complete = ref(false);
const restart = (next?: 'none' | 'each' | 'all') => {
  if (next) mode.value = next;
  complete.value = false;
  run.value += 1;
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">逐行揭示</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        每个任务一行，步骤挂在下面，涉及的文件用小标签标出。点任务行可以折叠 / 展开。跑完后每个任务自己折起来。
      </p>
      <div class="flex min-h-[360px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[520px] flex-col items-center gap-4">
          <MeiTaskList :key="`${run}-${mode}`" :tasks="tasks" :collapse-on-complete="mode === 'none' ? false : mode === 'all' ? 'all' : true" @complete="complete = true" />
          <MeiAgentThinking v-if="!complete" variant="stars" tone="subtle" label="处理中" />
          <MeiButton v-if="complete" variant="secondary" :leading-icon="RiRestartLine" @click="restart()">再跑一次</MeiButton>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">折叠时机</h2>
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <MeiButton :variant="mode === 'each' ? 'primary' : 'secondary'" size="small" @click="restart('each')">各自完成即折叠</MeiButton>
        <MeiButton :variant="mode === 'all' ? 'primary' : 'secondary'" size="small" @click="restart('all')">全部完成后一起折叠</MeiButton>
        <MeiButton :variant="mode === 'none' ? 'primary' : 'secondary'" size="small" @click="restart('none')">不折叠</MeiButton>
      </div>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        上面那块按这里的选项重新运行。真实事件驱动时传 <code class="font-mono">:revealed="4"</code>（任务行算 1，每步算 1），内部计时就不再插手。
      </p>
      <div class="flex min-h-[120px] items-center justify-center rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiTaskList :tasks="[tasks[0]!]" :revealed="4" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">节奏</h2>
      <!-- check-copy:ignore -->
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary"><code class="font-mono">start-delay</code> 是第一行落下前的停顿，<code class="font-mono">step-interval</code> 是每行之间的间隔（默认 320 / 850 毫秒）。左边快，右边慢。</p>
      <div class="flex min-h-[260px] flex-wrap items-center justify-center gap-10 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="flex w-full max-w-[440px] flex-col gap-3">
          <MeiTaskList :key="`fast-${run}`" :tasks="[tasks[0]!]" :start-delay="0" :step-interval="260" />
          <span class="text-caption-1-medium text-text-tertiary">:start-delay="0" :step-interval="260"</span>
        </div>
        <div class="flex w-full max-w-[440px] flex-col gap-3">
          <MeiTaskList :key="`slow-${run}`" :tasks="[tasks[1]!]" :start-delay="600" :step-interval="1400" />
          <span class="text-caption-1-medium text-text-tertiary">:start-delay="600" :step-interval="1400"</span>
        </div>
        <MeiButton variant="secondary" :leading-icon="RiRestartLine" class="w-fit" @click="run += 1">两边同时重跑</MeiButton>
      </div>
    </section>
  </div>
</template>
