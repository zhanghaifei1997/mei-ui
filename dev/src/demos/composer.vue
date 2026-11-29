<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import {
  MeiButton,
  MeiChatComposer,
  MeiComposer,
  MeiComposerLoader,
  MeiComposerStatusBar,
  MeiContextRing,
  MeiGlassComposer,
  MeiModelPicker,
  MeiPermissionMenu,
  RiFileTextLine,
  RiSparkling2Line,
  fromText,
  toast,
  type ComposerSubmit,
  type TokenInputValue,
  type TokenTrigger,
} from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 Composer / GlassComposer / StatusBar，未使用其源码。
const triggers: TokenTrigger[] = [
  { char: '@', type: 'file', title: '文件', items: [{ id: 'brief.md', label: '需求简报.md', description: '文档', icon: RiFileTextLine }] },
  {
    char: '/',
    type: 'command',
    title: '命令',
    boundary: 'start',
    tone: 'accent',
    items: [{ id: 'summarize', label: '总结', description: '写一份摘要', icon: RiSparkling2Line }],
  },
];

const working = ref(false);
const draft = shallowRef<TokenInputValue | undefined>();
const project = ref('mei-ui');
const mode = ref('agent');
const context = ref(57);
const last = ref('（还没发送）');
const submit = ({ text }: ComposerSubmit) => {
  last.value = text;
  working.value = true;
  window.setTimeout(() => (working.value = false), 3200);
};

/* ---------------------------------------------- 零件 */
const pillValue = shallowRef<TokenInputValue | undefined>(fromText('审阅 [@需求简报.md](file:brief.md)，并列出风险'));
const permission = ref<'auto' | 'plan' | 'bypass'>('plan');
const PERMISSION_LABELS = { auto: '自动', plan: '规划', bypass: '全部放行' };
const model = ref('anthropic/claude-sonnet-4-5');
const effort = ref(3);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整装：胶囊 + 状态行</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        一行的胶囊编辑器，下面一条状态行（分支、项目文件夹菜单、智能体模式、上下文用量）。发送后进入「工作中」：上方出现思考行，胶囊后面亮起光带，控件变成液态玻璃。
      </p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <div class="mx-auto w-full max-w-[560px]">
          <MeiChatComposer
            v-model:value="draft"
            :working="working"
            :triggers="triggers"
            v-model:project="project"
            :projects="['mei-ui', 'design-tokens', 'docs-site']"
            v-model:mode="mode"
            :modes="[
              { id: 'agent', label: '智能体' },
              { id: 'chat', label: '对话' },
              { id: 'review', label: '审查' },
            ]"
            :context="context"
            @submit="submit"
            @stop="working = false"
            @attach="(source) => toast(`附件来源：${source}`, { duration: 1600 })"
          />
        </div>
        <div class="mt-4 flex flex-wrap items-center gap-3 text-caption-1-regular text-text-tertiary">
          <MeiButton size="small" :variant="working ? 'primary' : 'secondary'" @click="working = !working">{{ working ? '停下' : '模拟工作中' }}</MeiButton>
          <label class="flex items-center gap-2">上下文 <input v-model.number="context" type="range" min="0" max="100" class="w-32" /></label>
          <span>最近发送：{{ last }}</span>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">零件</h2>
      <div class="flex flex-col gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div>
          <p class="mb-2 text-caption-1-medium text-text-tertiary">单独的胶囊</p>
          <div class="mx-auto max-w-[560px]"><MeiComposer v-model:value="pillValue" :triggers="triggers" @submit="(s) => toast(`已提交：${s.text.slice(0, 40)}`, { duration: 2000 })" /></div>
        </div>
        <div>
          <p class="mb-2 text-caption-1-medium text-text-tertiary">状态行</p>
          <div class="mx-auto max-w-[560px]"><MeiComposerStatusBar branch="feat/composer" project="mei-ui" :projects="['mei-ui', 'design-tokens']" mode="agent" :modes="[{ id: 'agent', label: '智能体' }, { id: 'chat', label: '对话' }]" :context="82" /></div>
        </div>
        <div class="flex flex-wrap items-center gap-6">
          <p class="text-caption-1-medium text-text-tertiary">权限菜单</p>
          <MeiPermissionMenu v-model:permission="permission" learn-more-href="#" />
          <span class="text-caption-1-regular text-text-tertiary">{{ PERMISSION_LABELS[permission] }}</span>
        </div>
        <div class="flex flex-wrap items-center gap-6">
          <p class="text-caption-1-medium text-text-tertiary">模型选择器</p>
          <MeiModelPicker v-model="model" v-model:effort="effort" />
          <span class="text-caption-1-regular text-text-tertiary">{{ model }} · 工作量 {{ effort }}</span>
        </div>
        <div class="flex flex-wrap items-center gap-6">
          <p class="text-caption-1-medium text-text-tertiary">上下文环</p>
          <MeiContextRing :value="12" />
          <MeiContextRing :value="57" />
          <MeiContextRing :value="96" />
          <MeiContextRing :value="57" pill />
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">液态玻璃</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        工作状态下的样子：光带一直转，玻璃编辑器的控件是半透明的玻璃。
      </p>
      <div class="rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <div class="mx-auto w-full max-w-[560px]">
          <MeiComposerLoader active>
            <MeiGlassComposer glass model="openai/gpt-5-mini" placeholder="随便问点什么…" />
          </MeiComposerLoader>
        </div>
      </div>
    </section>
  </div>
</template>
