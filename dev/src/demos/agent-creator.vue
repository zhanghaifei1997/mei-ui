<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import {
  AGENT_FACES,
  AGENT_LANGUAGES,
  AVATAR_COLORS,
  AVATAR_SHAPES,
  MeiAgentAvatar,
  MeiAgentCreator,
  MeiButton,
  MeiDrawer,
  MeiDrawerTrigger,
  speakAgentText,
  toast,
  type AgentProfile,
} from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 AgentCreator，未使用其源码。
const agent = ref<AgentProfile>({
  name: '云工程师',
  tagline: '云端',
  description: '帮你处理服务器架构、云成本和部署。',
  shape: 'cloud',
  face: 'thinking',
  color: 'peach',
  voice: '婷婷',
  language: 'auto',
  notify: true,
  speed: 1,
});
const changes = ref(0);
const lastChange = ref('（还没改）');
/** 把档案里的 id 换成页面上显示的中文名 */
const labelOf = (entries: readonly { id: string; label: string }[], id: string) => entries.find((entry) => entry.id === id)?.label ?? id;
const onChange = (next: AgentProfile) => {
  changes.value += 1;
  lastChange.value = `${labelOf(AVATAR_SHAPES, next.shape)} · ${labelOf(AGENT_FACES, next.face)} · ${labelOf(AVATAR_COLORS, next.color)}`;
};

// 抽屉里的用法：非受控，父级给定高度，块自己滚动
const closed = ref(0);
const draft = shallowRef<AgentProfile | null>(null);

// 试听：浏览器自带的语音合成；speakAgentText 返回停止函数
const speaking = ref(false);
let stopSpeech: (() => void) | null = null;
const toggleSpeech = () => {
  if (stopSpeech) {
    stopSpeech();
    return;
  }
  speaking.value = true;
  stopSpeech = speakAgentText(agent.value, '你好，我是云工程师，可以帮我看看服务器的事吗？', () => {
    speaking.value = false;
    stopSpeech = null;
  });
  toast('正在用本机的声音朗读', { duration: 1400 });
};
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">整块：受控的档案</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        父级给定固定高度，块填满并在内部滚动。中间的表情各自轻轻浮动（按钮位置不动，好点）；每次改动都把完整的档案交回给宿主。
      </p>
      <div class="flex flex-wrap items-start gap-8 rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <div class="h-[760px] w-[372px]">
          <MeiAgentCreator v-model:profile="agent" sample="你好，我是云工程师。" @change="onChange" />
        </div>
        <div class="flex min-w-[220px] flex-1 flex-col gap-4">
          <MeiAgentAvatar :shape="agent.shape" :face="agent.face" :color="agent.color" :size="72" :label="agent.name" />
          <p class="text-caption-1-regular text-text-tertiary">改动 {{ changes }} 次 · 最近 {{ lastChange }}</p>
          <pre class="overflow-auto rounded-2xl bg-background-primary-default p-4 text-caption-1-regular text-text-secondary">{{ JSON.stringify(agent, null, 2) }}</pre>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">放在抽屉里：非受控，带关闭按钮</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">块不存任何东西，也不请求权限：语言、通知、声音都只是交给应用使用的偏好。</p>
      <div class="rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <MeiDrawerTrigger>
          <MeiButton @click="draft = null">新建智能体</MeiButton>
          <MeiDrawer placement="end" aria-label="新建智能体" class-name="p-4">
            <template #default="{ close }">
              <div class="h-full">
                <MeiAgentCreator show-close @change="(next) => (draft = next)" @close="close(); closed += 1" />
              </div>
            </template>
          </MeiDrawer>
        </MeiDrawerTrigger>
        <p class="mt-4 text-caption-1-regular text-text-tertiary">关闭按钮按过 {{ closed }} 次 · 档案 {{ draft ? JSON.stringify(draft) : '（还没改）' }}</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">声音和偏好</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        声音、语言、通知和语速只是档案里的四个字段，怎么用由应用决定。这里用浏览器自带的语音合成把示例句子读出来——只用到本机的声音，不发任何请求。
      </p>
      <div class="flex flex-wrap items-start gap-8 rounded-3xl border border-border-button-default bg-background-secondary-default p-8">
        <div class="h-[760px] w-[372px]">
          <MeiAgentCreator v-model:profile="agent" sample="你好，我是云工程师。" @change="onChange" />
        </div>
        <div class="flex min-w-[220px] flex-1 flex-col gap-4">
          <MeiButton :variant="speaking ? 'primary' : 'secondary'" class="w-fit" @click="toggleSpeech">{{ speaking ? '停止' : '试听示例' }}</MeiButton>
          <dl class="flex flex-col gap-2 text-body-regular">
            <div class="flex justify-between gap-4"><dt class="text-text-tertiary">声音</dt><dd class="text-text-primary">{{ agent.voice || '（未选）' }}</dd></div>
            <div class="flex justify-between gap-4"><dt class="text-text-tertiary">语言</dt><dd class="text-text-primary">{{ labelOf(AGENT_LANGUAGES, agent.language) }}</dd></div>
            <div class="flex justify-between gap-4"><dt class="text-text-tertiary">通知</dt><dd class="text-text-primary">{{ agent.notify ? '开' : '关' }}</dd></div>
            <div class="flex justify-between gap-4"><dt class="text-text-tertiary">语速</dt><dd class="text-text-primary">{{ agent.speed }}×</dd></div>
          </dl>
          <p class="text-caption-1-regular text-text-tertiary">同一个档案：在这一块里改声音，上面那块的预览也跟着变。</p>
        </div>
      </div>
    </section>
  </div>
</template>
