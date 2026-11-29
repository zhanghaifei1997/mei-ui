<script setup lang="ts">
import { ref, shallowRef, watch } from 'vue';
import {
  MeiAgentAvatar,
  MeiAgentCreator,
  MeiMultiAgentChat,
  MULTI_AGENTS,
  MULTI_CONVERSATIONS,
  toast,
  type AgentProfile,
  type ComposerSubmit,
  type MultiAgent,
  type MultiConversation,
  type MultiMessage,
  type MultiTheme,
} from '@mei/ui';
import { templateNav } from '../template-nav';

// 原创实现：对标 BoardUI Pro 的 Multi-agent Chat，未使用其源码。
const activeId = ref('c2');
// 会话列表归这里所有：置顶、重命名、群组编辑、删除都改这份列表
const conversations = ref<MultiConversation[]>(MULTI_CONVERSATIONS.map((entry) => ({ ...entry, participantIds: [...entry.participantIds] })));
const nameOf = (id: string) => MULTI_AGENTS.find((agent) => agent.id === id)?.name ?? id;
const messages = ref<MultiMessage[]>([
  // a4 是市场里管数字的那位，名字直接取库里的样例数据
  { id: 'x1', authorId: null, text: `发布说明的第二稿已经写好了。${nameOf('a4')}，能帮忙核对一下数字吗？`, at: Date.now() - 300000 },
  { id: 'x2', authorId: 'a4', text: '好的。合计与账目导出一致；摘要里有两个百分比的进位方向和表格相反。', at: Date.now() - 240000 },
]);
const theme = ref<MultiTheme>('system');
const last = ref('（还没发送）');

// 一轮对话交给组件自己跑：发出后，会话里的每个智能体依次「思考」再作答。
// 这里用定时器冒充模型服务；真实项目里就是 fetch('/api/agents/respond', { signal }) 然后返回 data.text。
const LINES = [
  '收到。我会从这里入手：{n}',
  '我把数字重新算了一遍——以第二张表为准。',
  '继续之前有两件事要定：范围，以及由谁拍板。',
  '简短地说：站得住脚。展开讲有三点需要注意。',
];
const respond = (agent: MultiAgent, thread: MultiMessage[], signal: AbortSignal) =>
  new Promise<string>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      const seed = thread.length + agent.id.charCodeAt(1);
      resolve(`${agent.name}：${LINES[seed % LINES.length]!}`);
    }, 1100 + (agent.id.charCodeAt(1) % 4) * 350);
    // 点击「停止」会中止 signal：在这里收摊，不再作答
    signal.addEventListener('abort', () => {
      window.clearTimeout(timer);
      reject(new DOMException('已停止', 'AbortError'));
    });
  });
const onSend = ({ text, agentIds }: ComposerSubmit & { agentIds: string[] }) => {
  last.value = text;
};
const onComposing = (ids: string[]) => {
  if (ids.length) toast(`${nameOf(ids[0]!)} 正在思考`, { duration: 1000 });
};

// 可复用的创建器：和上面市场里的是同一位智能体（a2）
const quill = MULTI_AGENTS.find((agent) => agent.id === 'a2')!;
const editable = shallowRef<AgentProfile>({ ...quill.profile });
// 从选择器发起群聊：一个新的群会话，头像在标题里依次到场
const onGroup = (ids: string[]) => {
  const id = `g-${Date.now()}`;
  conversations.value = [{ id, title: ids.map(nameOf).join(' · '), participantIds: ids, lastMessage: '新建的群组', lastAt: '刚刚' }, ...conversations.value];
  activeId.value = id;
  messages.value = [];
  toast(`开始群聊：${ids.map(nameOf).join('、')}`, { duration: 1800 });
};
const pin = (entry: MultiConversation) => {
  conversations.value = conversations.value.map((item) => (item.id === entry.id ? { ...item, pinned: !item.pinned } : item));
  toast(entry.pinned ? '已取消置顶' : '已置顶', { duration: 1400 });
};
const rename = (entry: MultiConversation, title: string) => {
  conversations.value = conversations.value.map((item) => (item.id === entry.id ? { ...item, title } : item));
  toast(`重命名为：${title}`, { duration: 1400 });
};
const editGroup = (entry: MultiConversation, group: { title: string; participantIds: string[] }) => {
  conversations.value = conversations.value.map((item) => (item.id === entry.id ? { ...item, ...group } : item));
  toast(`群组已更新：${group.title}`, { duration: 1400 });
};
const remove = (entry: MultiConversation) => {
  conversations.value = conversations.value.filter((item) => item.id !== entry.id);
  if (activeId.value === entry.id) activeId.value = conversations.value[0]?.id ?? '';
  toast(`已删除：${entry.title}`, { duration: 1400 });
};
const feedback = (message: MultiMessage, verdict: 'up' | 'down') => {
  messages.value = messages.value.map((item) => (item.id === message.id ? { ...item, feedback: verdict } : item));
  toast(verdict === 'up' ? '已标记为有帮助' : '已标记为没帮助', { duration: 1400 });
};
// 主题只切演示页自己的 .dark；真实项目里由宿主决定怎么应用
watch(
  theme,
  (value) => {
    const root = document.querySelector('.mei-ui');
    const dark = value === 'dark' || (value === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    root?.classList.toggle('dark', dark);
  },
  { immediate: true },
);
</script>

<template>
  <div>
    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">完整界面</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        左边是会话列表（搜索、置顶、行内重命名、群组编辑），中间是对话，右边是智能体市场、插件和设置的标签页。一轮对话交给组件的应答函数跑：发出后会话里的智能体依次思考、作答，点「停止」可随时中止。
      </p>
      <MeiMultiAgentChat
        v-model:active-id="activeId"
        :conversations="conversations"
        v-model:messages="messages"
        :respond="respond"
        v-model:theme="theme"
        :crumbs="[{ label: 'MeiUI 团队' }, { label: '智能体' }]"
        @send="onSend"
        @update:composing="onComposing"
        @stop="toast('已停止', { duration: 1000 })"
        @error="(error) => toast(`出错：${String(error)}`, { duration: 2000 })"
        @start-group="onGroup"
        @new-conversation="activeId = 'c1'"
        @pin="pin"
        @rename="rename"
        @update-group="editGroup"
        @remove="remove"
        @feedback="feedback"
        @copy="toast('已复制整段对话', { duration: 1400 })"
        @copy-message="toast('已复制这条回复', { duration: 1400 })"
      />
      <p class="mt-4 text-caption-1-regular text-text-tertiary">最近发送：{{ last }}</p>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">可复用的智能体创建器</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        上面点智能体行里的编辑，打开的就是这一块。它也能单独放在任何侧栏里（见 <a href="#/agent-creator" class="text-accent-600 hover:underline">智能体创建器</a>）：受控地拿到整份档案。</p>
      <div class="flex flex-wrap items-start gap-8 rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <div class="h-[720px] w-[372px]">
          <MeiAgentCreator v-model:profile="editable" sample="你好，我是你的写作助手。" />
        </div>
        <div class="flex min-w-[220px] flex-1 flex-col gap-3">
          <MeiAgentAvatar :shape="editable.shape" :face="editable.face" :color="editable.color" :size="72" :label="editable.name" />
          <p class="text-body-regular text-text-secondary">{{ editable.tagline }} · {{ editable.voice || '未选声音' }} · {{ editable.speed }}×</p>
          <p class="text-caption-1-medium text-text-tertiary">档案随每次改动交回宿主，由宿主写回自己的智能体列表。这里拿的是上面市场里一位智能体档案的副本。</p>
        </div>
      </div>
    </section>

    <section>
      <h2 class="mb-1.5 text-title-3-medium text-text-primary">连接你的应答服务</h2>
      <p class="mb-3 max-w-3xl text-body-regular text-text-secondary">
        <!-- check-copy:ignore -->
        <code class="font-mono">respond(agent, thread, signal)</code> 对每个应答的智能体各调一次：拿到智能体、到目前为止的对话，以及一个在点击「停止」时中止的 signal；返回（或 resolve）回复文本，抛出的错误会以 <code class="font-mono">error</code> 事件交回。真实项目里就是 <code class="font-mono">fetch('/api/agents/respond', { signal })</code>。
      </p>
      <div class="rounded-3xl border border-border-button-default bg-background-primary-default p-8">
        <!-- check-copy:ignore -->
        <pre class="overflow-x-auto rounded-2lg bg-background-secondary-default p-4 font-mono text-caption-1-regular leading-5 text-text-primary"><code>&lt;MeiMultiAgentChat
  v-model:messages="messages"
  :respond="async (agent, thread, signal) => {
    const response = await fetch('/api/agents/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent, messages: thread }),
      signal,
    });
    if (!response.ok) throw new Error('智能体应答失败');
    return (await response.json()).text;
  }}"
/&gt;</code></pre>
        <p class="mt-3 text-caption-1-medium text-text-tertiary">
          不传应答函数时组件不替你跑：只发出「发送」「停止」两个事件，消息和「正在写的智能体」完全由宿主维护。这一页的演示用定时器冒充模型服务。
        </p>
      </div>
    </section>
  </div>
</template>
