<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import {
  MeiAgentChat,
  MeiAgentChatHistory,
  MeiAgentComposer,
  MeiAgentMessage,
  MeiSegmentedControl,
  MeiSegmentedControlItem,
  MeiSwitch,
  toast,
  useAgentChat,
  type AgentMessage,
  type AgentMessagePart,
  type ChatThreadSummary,
} from '@mei/ui';

// 三种接入场景。切换时整块重挂：endpoint 只在挂载时读一次。
// 一页只放一个 MeiAgentChat：历史在挂载时读入，放两个会各存各的、互相覆盖。
const SCENARIOS = {
  demo: {
    mode: 'demo',
    endpoint: '/api/chat',
    usage: '<MeiAgentChat mode="demo" contained />',
    hint: 'mode="demo"：不需要后端。回答是写好的脚本，但思考过程、工具调用、流式、停止、历史、导出都和接了真模型时一样。',
  },
  live: {
    mode: 'auto',
    endpoint: '/api/chat',
    usage: '<MeiAgentChat contained />',
    hint: '默认 mode="auto"：先 GET /api/chat 探测运行时，再 POST 取 UI message stream。这里由 dev server 的假路由代答（见 dev/vite.config.ts），回复里带思考过程和一次工具调用。',
  },
  unconfigured: {
    mode: 'auto',
    endpoint: '/api/chat?unconfigured=1',
    usage: '<MeiAgentChat endpoint="/api/chat" />  // 路由返回 configured: false',
    hint: '路由报告没有配置密钥时，输入框换成配置步骤；"跳过，看演示"切到脚本演示，并记住这个选择。',
  },
} as const;
type Scenario = keyof typeof SCENARIOS;
const scenario = ref<Scenario>('demo');
const current = () => SCENARIOS[scenario.value];

/* ---------------------------------------------- 消息的几种分片 */

const now = Date.now();
const richParts: AgentMessagePart[] = [
  { type: 'reasoning', text: '用户想要一份产品更新。我按"上线了什么、怎么交付、怎么部署"三句话来组织，先确认本次版本包含的范围。', state: 'done' },
  { type: 'tool', toolCallId: 'call-1', toolName: '查询版本记录', input: { version: 'v0.1.0' }, output: { features: ['流式对话', '仪表盘', '登录注册'], breaking: 0 }, state: 'complete' },
  { type: 'tool', toolCallId: 'call-2', toolName: '生成更新说明', input: { style: '简洁' }, state: 'running' },
  { type: 'text', text: '用三句话写一份产品更新：\n本次上线了带历史记录的**流式对话**、一个仪表盘，以及登录和注册页面，全部由同一套基础组件搭成。\n每一块都以源码形式交付，没有任何部分锁在包里。' },
];
const markdownParts: AgentMessagePart[] = [
  {
    type: 'text',
    text: '带 Markdown 的正文交给插槽渲染：\n\n- **加粗**、`行内代码`、[链接](https://boardui.com)\n- 列表第二项\n\n正文里的换行、强调都由宿主自己的渲染器决定，MeiUI 不强制任何 Markdown 库。',
  },
];
const imageParts: AgentMessagePart[] = [{ type: 'file', url: '/carousel/floral.webp', mediaType: 'image/webp', name: '花艺图' }, { type: 'text', text: '这条消息带一张图片附件。' }];

/** 极简的 Markdown 演示：只认加粗和行内代码。真实项目里换成 markdown-it 之类的渲染器。 */
const renderInline = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code class="rounded-md bg-background-secondary-default px-1 py-0.5 font-mono">$1</code>')
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" rel="noreferrer" class="text-accent-600 hover:underline">$1</a>');
const renderMarkdown = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((block) => (/^(- .*(\n- .*)*)/.test(block) ? `<ul class="flex list-disc flex-col gap-1 ps-5">${block.replace(/^- (.*)$/gm, '<li>$1</li>')}</ul>` : `<p>${renderInline(block).replace(/\n/g, '<br />')}</p>`))
    .join('');

/* ---------------------------------------------- 自定义流式后端 */

/** 一个不走网络的后端：异步可迭代地吐出分片。OpenAI 风格的 SSE 都可以这样接（见 createSseBackend / createOpenAiBackend）。 */
const localBackend = {
  async *send(messages: AgentMessage[], { signal }: { signal: AbortSignal }) {
    const question = messages[messages.length - 1]?.parts.find((part) => part.type === 'text');
    const reply = `这是自定义后端的回答。你说的是：「${(question as { text?: string } | undefined)?.text ?? ''}」。`;
    yield { type: 'reasoning-delta', delta: '模拟一段思考过程。' } as const;
    yield { type: 'reasoning-end' } as const;
    for (const char of reply) {
      if (signal.aborted) return;
      await new Promise((done) => setTimeout(done, 40));
      yield { type: 'text-delta', delta: char } as const;
    }
    yield { type: 'finish' } as const;
  },
};
const bare = useAgentChat({ backend: localBackend });
const bareDraft = ref('');
const bareSend = async () => {
  const text = bareDraft.value.trim();
  bareDraft.value = '';
  await bare.sendMessage(text);
};

/* ---------------------------------------------- 零件单独使用 */

const sampleThreads = ref<ChatThreadSummary[]>([
  { id: 't-1', title: '给年费套餐写一封续费邮件', updatedAt: now - 4 * 60 * 1000, unread: true },
  { id: 't-2', title: '介绍一下这个模板能做什么', updatedAt: now - 35 * 60 * 1000 },
  { id: 't-3', title: '给日程类应用起五个名字', updatedAt: now - 3 * 60 * 60 * 1000, unread: true },
  { id: 't-4', title: '怎么接入模型密钥？', updatedAt: now - 26 * 60 * 60 * 1000 },
]);
const activeId = ref('t-2');

const draft = ref('');
const composerBusy = ref(false);
const lastPayload = ref('');

// 下面几个处理函数只动演示数据：真实使用时这些状态由 MeiAgentChat 自己管
const renameThread = (id: string, title: string) => {
  sampleThreads.value = sampleThreads.value.map((thread) => (thread.id === id ? { ...thread, title } : thread));
};
const toggleUnread = (id: string) => {
  sampleThreads.value = sampleThreads.value.map((thread) => (thread.id === id ? { ...thread, unread: !thread.unread } : thread));
};
const deleteThread = (id: string) => {
  sampleThreads.value = sampleThreads.value.filter((thread) => thread.id !== id);
  if (activeId.value === id) activeId.value = sampleThreads.value[0]?.id ?? '';
};
const newChat = () => {
  const id = `t-${now}`;
  sampleThreads.value = [{ id, title: '新对话', updatedAt: Date.now() }, ...sampleThreads.value];
  activeId.value = id;
};

/** 模拟上传：进度从 0 走到 1，完成后给回一个本地地址。 */
const fakeUpload = async (file: File, { onProgress }: { onProgress: (fraction: number) => void }) => {
  for (let step = 1; step <= 10; step++) {
    await new Promise((done) => setTimeout(done, 120));
    onProgress(step / 10);
  }
  return { url: URL.createObjectURL(file), mediaType: file.type, name: file.name };
};

const showStatus = ref(true);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">接入场景</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        整屏聊天：左侧导航、中间对话、右侧历史。历史存在浏览器的 <code class="font-mono">localStorage</code> 里，刷新不丢；导出按钮把它下载成 JSON。
      </p>
      <div class="mb-3 flex flex-wrap items-center gap-3">
        <MeiSegmentedControl v-model="scenario" aria-label="接入场景">
          <MeiSegmentedControlItem id="demo">脚本演示</MeiSegmentedControlItem>
          <MeiSegmentedControlItem id="live">真实路由</MeiSegmentedControlItem>
          <MeiSegmentedControlItem id="unconfigured">未配置密钥</MeiSegmentedControlItem>
        </MeiSegmentedControl>
        <code class="text-caption-1-regular text-text-tertiary">{{ current().usage }}</code>
      </div>
      <p class="mb-3 text-body-regular text-text-secondary">{{ current().hint }}</p>

      <div class="overflow-hidden rounded-3xl">
        <MeiAgentChat :key="scenario" contained :mode="current().mode" :endpoint="current().endpoint" :user="{ name: '张海', initials: '张' }" />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">消息的几种分片</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        一条消息由若干分片组成：思考过程（流式结束后自动折叠）、工具调用（运行中 / 已完成 / 失败，点开看输入输出）、正文、图片附件。只传
        <code class="font-mono">text</code> 的旧用法不变。
      </p>
      <div class="flex flex-col gap-5 rounded-3xl bg-background-secondary-default p-4 pt-6">
        <MeiAgentMessage role="user" text="用三句话写一份产品更新" :at="now - 90 * 1000" />
        <MeiAgentMessage role="assistant" :parts="richParts" :at="now - 88 * 1000" />
        <MeiAgentMessage role="user" :parts="imageParts" :at="now - 60 * 1000" />
        <MeiAgentMessage role="assistant" text="流式输出时，操作区不响应点击，段尾有一个闪烁的光标；回复结束后再出现。" streaming />
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">正文走 Markdown 插槽</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        MeiUI 自己不渲染 Markdown，也不带任何 Markdown 库：给 <code class="font-mono">#markdown</code> 插槽一个渲染器，每一段正文都会经过它。这里是一个只认加粗和行内代码的极简实现。
      </p>
      <div class="rounded-3xl bg-background-secondary-default p-4 pt-6">
        <MeiAgentMessage role="assistant" :parts="markdownParts" :actions="['copy']">
          <template #markdown="{ text }">
            <div class="flex flex-col gap-2 text-body-regular text-text-primary" v-html="renderMarkdown(text)" />
          </template>
        </MeiAgentMessage>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">自定义流式后端</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        后端就是一个 <code class="font-mono">send(messages, {'{ signal }'})</code>，返回异步可迭代的分块，不依赖任何模型 SDK。整屏用
        <code class="font-mono">&lt;MeiAgentChat :backend="…" /&gt;</code>；只要零件时用 <code class="font-mono">useAgentChat</code>
        自己拼界面——下面这块就是。OpenAI 风格的 SSE 用 <code class="font-mono">createOpenAiBackend</code>，别的协议用
        <code class="font-mono">createSseBackend</code> 加一个映射函数。
      </p>
      <div class="flex flex-col gap-5 rounded-3xl bg-background-secondary-default p-4 pt-6">
        <MeiAgentMessage v-for="message in bare.messages.value" :key="message.id" :role="message.role" :parts="message.parts" :streaming="bare.busy.value && message === bare.messages.value[bare.messages.value.length - 1]" />
        <MeiAgentMessage v-if="bare.messages.value.length === 0" role="assistant" text="在下面输入一句话，本地后端会流式回答。" :actions="false" />
        <div class="flex items-center gap-2">
          <input v-model="bareDraft" aria-label="发给自定义后端的消息" placeholder="随便问点什么" class="h-9 min-w-0 flex-1 rounded-2lg border border-border-button-default bg-background-primary-default px-3 text-body-regular text-text-primary outline-none focus:ring-2 focus:ring-border-focus-ring" @keydown.enter.prevent="bareSend" />
          <MeiAgentComposer v-model="bareDraft" :busy="bare.busy.value" :message-count="bare.messages.value.length" :show-status="false" class="w-auto" @submit="bare.sendMessage($event.parts)" @stop="bare.stop()" />
        </div>
        <p class="text-caption-1-regular text-text-tertiary">分片用 <code class="font-mono">applyAgentChunk</code> 折叠成消息；分块类型见 <code class="font-mono">AgentStreamChunk</code>。</p>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">零件单独使用</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        不需要整屏时，输入框、消息、历史栏都能单独放进你自己的页面。它们都是受控的：数据从 <code class="font-mono">props</code> 进，操作从事件出。
      </p>
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <MeiSwitch v-model="showStatus" aria-label="显示状态行" />
        <span class="text-body-regular text-text-secondary">输入区的状态行可以关掉（<code class="font-mono">show-status</code>）；附件按钮默认不显示，传入 <code class="font-mono">upload</code> 才出现。</span>
      </div>
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-[260px_minmax(0,1fr)]">
        <div class="h-[460px]">
          <MeiAgentChatHistory
            :threads="sampleThreads"
            :active-id="activeId"
            :user="{ name: '张海', initials: '张' }"
            @select="activeId = $event"
            @new-chat="newChat"
            @rename="renameThread"
            @toggle-unread="toggleUnread"
            @delete="deleteThread"
            @export="toast('已导出 4 个对话', { duration: 2000 })"
            @logout="toast('logout 事件：由宿主决定做什么', { duration: 2000 })"
            @settings="toast('settings 事件：宿主监听后这一行才出现', { duration: 2000 })"
          />
        </div>

        <div class="flex min-w-0 flex-col gap-5 rounded-3xl bg-background-secondary-default p-4 pt-6">
          <MeiAgentMessage
            role="assistant"
            :text="['本次上线了带历史记录的流式对话、一个仪表盘，以及登录和注册页面，全部由同一套基础组件搭成。', '每一块都以源码形式交付，没有任何部分锁在包里。它可以部署在任何环境，并使用你自己的模型密钥。'].join('\n')"
            :at="now - 88 * 1000"
          />
          <MeiAgentMessage role="assistant" text="流式输出中：操作区隐藏，光标在段尾闪烁。" streaming />
          <div class="mt-auto flex flex-col gap-2">
            <MeiAgentComposer
              v-model="draft"
              :busy="composerBusy"
              :message-count="3"
              model="mei/dev-replay"
              provider="演示路由"
              :upload="{ upload: fakeUpload, accept: 'image/*' }"
              :show-status="showStatus"
              @submit="lastPayload = `text=${JSON.stringify($event.text)} · files=${$event.files.length}`"
              @stop="composerBusy = false"
              @error="toast($event, { duration: 2000 })"
            />
            <p class="text-caption-1-regular text-text-tertiary">
              提交载荷：{{ lastPayload || '（还没提交）' }}。
              <template v-if="!composerBusy">
                <button type="button" class="cursor-pointer text-accent-600 hover:underline" @click="composerBusy = true">演示生成中</button>
              </template>
              <template v-else>
                生成中时按钮换成停止、输入框后面的光效开始转。<button type="button" class="cursor-pointer text-accent-600 hover:underline" @click="composerBusy = false">停掉</button>
              </template>
            </p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
