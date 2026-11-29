<script setup lang="ts">
import { ref } from 'vue';
import { MeiAiChat, toast, type AiChatTurn } from '@mei/ui';

// 原创实现：对标 BoardUI Pro 的 AI Chat，未使用其源码。发送后模拟一段流式回复。
const turns = ref<AiChatTurn[]>([
  {
    id: 't1',
    role: 'user',
    text: '更新我们的深色模式颜色令牌，并在注册表里加一个可复用的主题切换组件。完成后跑一遍代码检查和生产构建。',
    at: Date.now() - 540000,
  },
  {
    id: 't2',
    role: 'assistant',
    text: '我先读了一遍令牌表。深色值就写在浅色值旁边，所以切换组件只需要切换根元素上的类名，别的都不用动。\n\n完成了。改了三个文件，图表色板没动。代码检查通过，生产构建 41 秒跑完。',
    at: Date.now() - 480000,
  },
]);
const working = ref(false);
const tab = ref('changes');
const TAB_LABELS: Record<string, string> = { changes: '更改', code: '代码' };
const last = ref('（还没发送）');
let timer: ReturnType<typeof setInterval> | undefined;
const REPLY = '收到。我会把深色表面提亮一档，注册切换组件，然后在汇报之前跑一遍代码检查和生产构建。';
const send = ({ text }: { text: string }) => {
  last.value = text;
  turns.value = [...turns.value, { id: `u-${Date.now()}`, role: 'user', text, at: Date.now() }];
  working.value = true;
  const id = `a-${Date.now()}`;
  let length = 0;
  timer = setInterval(() => {
    length = Math.min(REPLY.length, length + 3);
    const reply = REPLY.slice(0, length);
    const done = length >= REPLY.length;
    turns.value = [...turns.value.filter((turn) => turn.id !== id), { id, role: 'assistant', text: reply, streaming: !done, at: Date.now() }];
    if (done) {
      clearInterval(timer);
      working.value = false;
    }
  }, 40);
};
const stop = () => {
  clearInterval(timer);
  working.value = false;
  turns.value = turns.value.map((turn) => (turn.streaming ? { ...turn, streaming: false } : turn));
};
</script>

<template>
  <div>
    <MeiAiChat
      v-model:tab="tab"
      :turns="turns"
      :working="working"
      :crumbs="[{ label: '星河科技' }, { label: 'mei-ui' }, { label: '深色模式令牌' }]"
      @send="send"
      @stop="stop"
      @select-chat="(chat) => toast(`打开对话：${chat.title}`, { duration: 1600 })"
      @action="(action) => toast(`操作：${action.label}`, { duration: 1600 })"
      @open-change="(change) => { tab = 'code'; toast(`查看 ${change.path}`, { duration: 1600 }); }"
      @accept-changes="toast('已接受全部改动', { duration: 1600 })"
      @discard-changes="toast('已放弃全部改动', { duration: 1600 })"
    />
    <p class="mt-4 text-caption-1-regular text-text-tertiary">面板 {{ TAB_LABELS[tab] ?? tab }} · 最近发送：{{ last }}</p>
  </div>
</template>
