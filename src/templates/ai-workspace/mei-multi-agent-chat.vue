<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's Multi-agent Chat.
 *
 * An agent product's workspace. Agents are people here: each has an identity
 * (see MeiAgentCreator and MeiAgentAvatar). The conversation list on the left
 * is searchable, keeps the pinned ones first, and each row has a compact
 * menu — pin, rename, edit the group, delete; a rename happens in the row
 * itself. The agent picker above the editor gathers the chosen agents into
 * compact chips, and starting a group carries that cluster into the
 * conversation's heading. A reply arrives from the agents in turn, each one
 * thinking before it writes, and can be marked helpful or not, or copied. On
 * the right, a panel of tabs: the market of agents, plugins, and the
 * workspace settings with their theme. The editor for an agent opens in a
 * drawer.
 *
 *   const agents = [{ id: 'a1', name: '星探', tagline: '调研', profile: { …AgentProfile } }];
 *   const conversations = [{ id: 'c1', title: '星探', participantIds: ['a1'], lastMessage: '…', lastAt: '2小时前' }];
 *   <MeiMultiAgentChat :agents="agents" :conversations="conversations" v-model:active-id="active" :messages="messages" :composing="['a1']" @send="send" @rename="(c, title) => save({ ...c, title })" />
 *
 * The list, the messages and the agents stay with the host: every change is
 * handed back — `rename`, `updateGroup`, `remove`, `pin`, `feedback`. To let
 * the component run a turn itself, pass `respond`: on send it appends the
 * user's message, then asks each agent of the conversation in turn, showing
 * it thinking meanwhile, and appends what comes back. Stop aborts the signal
 * `respond` was given. Reduced motion skips the entrances.
 */
import type { AgentProfile } from '@/blocks/agent-avatar/avatar-shapes';
import type { TokenInputValue } from '@/base/token-input/token-input-model';
import type { TokenTrigger } from '@/base/token-input/token-input-engine';
import type { ComposerSubmit } from '@/blocks/composer/mei-composer.vue';

export interface MultiAgent {
  id: string;
  name: string;
  tagline: string;
  profile: AgentProfile;
}

export interface MultiConversation {
  id: string;
  title: string;
  /** The agents in it; a group has more than one. */
  participantIds: string[];
  lastMessage: string;
  /** Already written out: "2小时前", "昨天". */
  lastAt: string;
  pinned?: boolean;
  unread?: boolean;
}

export interface MultiMessage {
  id: string;
  /** The agent who wrote it; `null` is the user. */
  authorId: string | null;
  text: string;
  at?: number;
  streaming?: boolean;
  /** What the user made of an agent's reply. */
  feedback?: 'up' | 'down';
}

export type MultiMarketTab = 'agents' | 'plugins' | 'settings';

export type MultiTheme = 'light' | 'dark' | 'system';

export interface MultiAgentChatProps {
  workspace?: string;
  agents?: MultiAgent[];
  conversations?: MultiConversation[];
  activeId?: string;
  defaultActiveId?: string;
  /** The active conversation's messages, oldest first. Leave it out (or bind `v-model:messages`) when `respond` runs the turn. */
  messages?: MultiMessage[];
  /** The agents now writing a reply. */
  composing?: string[];
  /**
   * Answers on the host's behalf, which lets the component run a turn itself:
   * called for each agent of the conversation in turn once the user sends,
   * with the agent, the conversation so far (the new message included) and a
   * signal that is aborted when the user presses Stop. Resolve with the reply's
   * text; a rejection ends the turn and is emitted as `error`. Without it the
   * host owns the turn: `send` and `stop` are emitted and `messages` /
   * `composing` are entirely the host's.
   *
   *   <MeiMultiAgentChat v-model:messages="messages" :respond="async (agent, thread, signal) => {
   *     const response = await fetch('/api/agents/respond', { method: 'POST', body: JSON.stringify({ agent, messages: thread }), signal });
   *     if (!response.ok) throw new Error('Agent response failed');
   *     return (await response.json()).text;
   *   }}" />
   */
  respond?: (agent: MultiAgent, messages: MultiMessage[], signal: AbortSignal) => Promise<string> | string;
  /** The agents picked in the picker above the editor. */
  picked?: string[];
  defaultPicked?: string[];
  marketTab?: MultiMarketTab;
  defaultMarketTab?: MultiMarketTab;
  /** The workspace theme the settings tab shows (`v-model:theme`). Putting it in effect is the host's. */
  theme?: MultiTheme;
  defaultTheme?: MultiTheme;
  /** The editor drawer is open, for the agent `editingId` names. */
  editorOpen?: boolean;
  editingId?: string | null;
  triggers?: TokenTrigger[];
  contained?: boolean;
}

const profile = (shape: AgentProfile['shape'], face: AgentProfile['face'], color: string, name: string, tagline: string): AgentProfile => ({
  name,
  tagline,
  description: '',
  shape,
  face,
  color,
  voice: '',
  language: 'auto',
  notify: true,
  speed: 1,
});

/** A demo cast of agents. */
export const MULTI_AGENTS: MultiAgent[] = [
  { id: 'a1', name: '星探', tagline: '调研', profile: profile('cloud', 'curious', 'sky', '星探', '调研') },
  { id: 'a2', name: '羽笔', tagline: '写作', profile: profile('heart', 'happy', 'rose', '羽笔', '写作') },
  { id: 'a3', name: '锻炉', tagline: '编程', profile: profile('shield', 'focused', 'teal', '锻炉', '编程') },
  { id: 'a4', name: '算盘', tagline: '核算', profile: profile('diamond', 'calm', 'lime', '算盘', '核算') },
  { id: 'a5', name: '灯塔', tagline: '客户支持', profile: profile('star', 'excited', 'tangerine', '灯塔', '客户支持') },
  { id: 'a6', name: '画眉', tagline: '设计', profile: profile('flower', 'shy', 'violet', '画眉', '设计') },
  { id: 'a7', name: '司南', tagline: '规划', profile: profile('squircle', 'neutral', 'mint', '司南', '规划') },
  { id: 'a8', name: '小笺', tagline: '总结', profile: profile('blob', 'wink', 'coral', '小笺', '总结') },
  { id: 'a9', name: '港湾', tagline: '运维', profile: profile('shield', 'calm', 'cyan', '港湾', '运维') },
  { id: 'a10', name: '流明', tagline: '数据分析', profile: profile('star', 'amazed', 'peach', '流明', '数据分析') },
];

const conversation = (id: string, title: string, participantIds: string[], lastMessage: string, lastAt: string, extra: Partial<Pick<MultiConversation, 'pinned' | 'unread'>> = {}): MultiConversation => ({
  id,
  title,
  participantIds,
  lastMessage,
  lastAt,
  ...extra,
});

/** Seven demo conversations. */
export const MULTI_CONVERSATIONS: MultiConversation[] = [
  conversation('c1', '星探', ['a1'], '我找到了三篇讲检索时序的论文，要听精简版吗？', '刚刚'),
  conversation('c2', '上线说明', ['a2', 'a3', 'a4'], '羽笔：第二稿已经写好，算盘正在核对数字。', '2小时前', { pinned: true }),
  conversation('c3', '锻炉', ['a3'], '不稳定的测试已定位到队列里的竞态，修复在一个分支里。', '5小时前', { unread: true }),
  conversation('c4', '版本发布群', ['a3', 'a7', 'a5'], '司南：17:00 封版。灯塔正在起草公告。', '昨天'),
  conversation('c5', '画眉', ['a6'], '图标集有两个方向，圆角那个在小尺寸下更清晰。', '星期一'),
  conversation('c6', '小笺', ['a8'], '摘要已发出：4 项决定、2 个待定问题、1 个阻塞。', '星期二'),
  conversation('c7', '定价评审', ['a4', 'a9', 'a10'], '流明：流失和第三个席位相关，和第一个无关。', '星期三'),
];

export const MULTI_MESSAGES: MultiMessage[] = [
  { id: 'm1', authorId: null, text: '关于长文档的检索时序，我们目前掌握哪些情况？', at: Date.now() - 1000 * 60 * 12 },
  { id: 'm2', authorId: 'a1', text: '关键在三件事：分块的顺序、召回多少候选，以及要不要重排。候选超过四十个左右，重排就开始值回成本。\n\n我找到了三篇讲检索时序的论文，要听精简版吗？', at: Date.now() - 1000 * 60 * 11 },
  { id: 'm3', authorId: null, text: '要，只讲会改变我们现有流程的部分。', at: Date.now() - 1000 * 60 * 9 },
];
</script>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiDrawer from '@/base/drawer/mei-drawer.vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiCheckbox from '@/base/checkbox/mei-checkbox.vue';
import MeiInput from '@/base/input/mei-input.vue';
import MeiModal from '@/base/modal/mei-modal.vue';
import MeiModalBody from '@/base/modal/mei-modal-body.vue';
import MeiModalFooter from '@/base/modal/mei-modal-footer.vue';
import MeiModalHeader from '@/base/modal/mei-modal-header.vue';
import MeiSegmentedControl from '@/base/segmented-control/mei-segmented-control.vue';
import MeiSegmentedControlItem from '@/base/segmented-control/mei-segmented-control-item.vue';
import MeiAgentAvatar from '@/blocks/agent-avatar/mei-agent-avatar.vue';
import MeiAgentCreator from '@/blocks/agent-creator/mei-agent-creator.vue';
import MeiAgentThinking from '@/blocks/agent-thinking/mei-agent-thinking.vue';
import MeiChatComposer from '@/blocks/composer/mei-chat-composer.vue';
import MeiTab from '@/base/tabs/mei-tab.vue';
import MeiTabList from '@/base/tabs/mei-tab-list.vue';
import MeiTabs from '@/base/tabs/mei-tabs.vue';
import { useControllable } from '@/aria/controllable';
import { useFormat } from '@/foundations/format';
import { RiAddLine, RiFileCopyLine, RiPinDistanceLine, RiSearchLine, RiSettings4Line, RiStore2Line, RiTeamLine, RiThumbDownLine, RiThumbUpLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import MeiAgentCluster from './mei-agent-cluster.vue';
import MeiConversationMenu from './mei-conversation-menu.vue';

defineOptions({ name: 'MeiMultiAgentChat' });

const props = withDefaults(defineProps<MultiAgentChatProps>(), {
  workspace: '星辰科技',
  agents: () => MULTI_AGENTS,
  conversations: () => MULTI_CONVERSATIONS,
  activeId: undefined,
  defaultActiveId: 'c1',
  messages: undefined,
  composing: undefined,
  picked: undefined,
  defaultPicked: () => [],
  marketTab: undefined,
  defaultMarketTab: 'agents',
  theme: undefined,
  defaultTheme: 'system',
  editorOpen: false,
  editingId: null,
  triggers: () => [],
  contained: false,
  respond: undefined,
});
const emit = defineEmits<{
  send: [submission: ComposerSubmit & { agentIds: string[] }];
  stop: [];
  /** A `respond` call failed for reasons other than Stop. */
  error: [error: unknown, agent: MultiAgent];
  'update:messages': [messages: MultiMessage[]];
  'update:composing': [agentIds: string[]];
  selectConversation: [conversation: MultiConversation];
  newConversation: [];
  'update:picked': [ids: string[]];
  startGroup: [agentIds: string[]];
  openEditor: [agent: MultiAgent | null];
  pin: [conversation: MultiConversation];
  rename: [conversation: MultiConversation, title: string];
  /** The group's new name and members. */
  updateGroup: [conversation: MultiConversation, group: { title: string; participantIds: string[] }];
  remove: [conversation: MultiConversation];
  /** The conversation in view was copied as text. */
  copy: [conversation: MultiConversation];
  copyMessage: [message: MultiMessage];
  feedback: [message: MultiMessage, verdict: 'up' | 'down'];
  'update:marketTab': [tab: MultiMarketTab];
  'update:theme': [theme: MultiTheme];
  'update:editorOpen': [open: boolean];
}>();
const format = useFormat();

const activeId = useControllable<string>(
  () => props.activeId,
  () => props.defaultActiveId,
  () => {
    if (activeConversation.value) emit('selectConversation', activeConversation.value);
  },
);
const activeConversation = computed(() => props.conversations.find((entry) => entry.id === activeId.value));
const picked = useControllable<string[]>(
  () => props.picked,
  () => props.defaultPicked,
  (next) => emit('update:picked', next),
);
const marketTab = useControllable<MultiMarketTab>(
  () => props.marketTab,
  () => props.defaultMarketTab,
  (next) => emit('update:marketTab', next),
);
const theme = useControllable<MultiTheme>(
  () => props.theme,
  () => props.defaultTheme,
  (next) => emit('update:theme', next),
);
const editorOpen = useControllable<boolean>(
  () => props.editorOpen,
  () => false,
  (next) => emit('update:editorOpen', next),
);
const editing = computed(() => props.agents.find((agent) => agent.id === props.editingId) ?? null);

const byId = computed(() => new Map(props.agents.map((agent) => [agent.id, agent])));
const agentOf = (id: string | null) => (id === null ? null : (byId.value.get(id) ?? null));

/* The conversation list: searchable, pinned first */
const query = ref('');
const needle = computed(() => query.value.trim().toLowerCase());
const listed = computed(() =>
  [...props.conversations]
    .filter((entry) => needle.value === '' || entry.title.toLowerCase().includes(needle.value) || entry.lastMessage.toLowerCase().includes(needle.value))
    .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned))),
);

/* Rename: in the row itself; Enter keeps the name, Escape leaves it. The field is found from the list
   (a template ref inside the loop would be filled as an array, one entry a row) */
const renaming = ref<string | null>(null);
const renameValue = ref('');
const listElement = ref<HTMLElement | null>(null);
const startRename = (conversation: MultiConversation) => {
  renaming.value = conversation.id;
  renameValue.value = conversation.title;
  nextTick(() => listElement.value?.querySelector<HTMLInputElement>('[data-rename]')?.focus());
};
const finishRename = (conversation: MultiConversation) => {
  const title = renameValue.value.trim();
  if (renaming.value !== null && title !== '' && title !== conversation.title) emit('rename', conversation, title);
  renaming.value = null;
};

/* Edit a group: its name and who is in it */
const group = ref<MultiConversation | null>(null);
const groupTitle = ref('');
const groupMembers = ref<string[]>([]);
const editGroup = (conversation: MultiConversation) => {
  group.value = conversation;
  groupTitle.value = conversation.title;
  groupMembers.value = [...conversation.participantIds];
};
const toggleMember = (id: string, member: boolean) => {
  groupMembers.value = member ? [...groupMembers.value.filter((entry) => entry !== id), id] : groupMembers.value.filter((entry) => entry !== id);
};
const saveGroup = () => {
  const title = groupTitle.value.trim();
  if (group.value && title !== '' && groupMembers.value.length > 1) emit('updateGroup', group.value, { title, participantIds: groupMembers.value });
  group.value = null;
};
const groupValid = computed(() => groupTitle.value.trim() !== '' && groupMembers.value.length > 1);

/* The picker: picking toggles; a group starts with what is picked */
const toggle = (id: string) => {
  picked.value = picked.value.includes(id) ? picked.value.filter((entry) => entry !== id) : [...picked.value, id];
};
const startGroup = () => {
  if (picked.value.length < 2) return;
  emit('startGroup', picked.value);
  picked.value = [];
};

/* The participants of the conversation in view: their avatars gather in the heading when the group starts */
const participants = computed(() => (activeConversation.value?.participantIds ?? []).map(agentOf).filter((agent) => agent !== null));
const entered = ref<string[]>([]);
let arrivals: ReturnType<typeof setTimeout>[] = [];
watch(
  () => activeConversation.value?.id,
  () => {
    // A group's agents arrive one after another, along an arc; a single chat simply shows
    arrivals.forEach(clearTimeout);
    entered.value = [];
    arrivals = participants.value.map((agent, index) => setTimeout(() => (entered.value = [...entered.value, agent!.id]), index * 140));
  },
  { immediate: true },
);
const draft = shallowRef<TokenInputValue | undefined>();

/* The thread and who is writing: the host's when it passes them, otherwise kept here.
   With `respond` the component runs the turn and writes both back. */
const messages = useControllable<MultiMessage[]>(
  () => props.messages,
  () => MULTI_MESSAGES,
  (next) => emit('update:messages', next),
);
const writing = useControllable<string[]>(
  () => props.composing,
  () => [],
  (next) => emit('update:composing', next),
);

const submit = (submission: ComposerSubmit) => {
  const payload = { ...submission, agentIds: activeConversation.value?.participantIds ?? picked.value };
  emit('send', payload);
  void runTurn(payload);
};

/** The turn in flight; Stop aborts it, which is the signal `respond` was given. */
let turn: AbortController | null = null;
const nextId = () => `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** With `respond`: the user's message lands, then each agent answers in turn. */
const runTurn = async (submission: ComposerSubmit & { agentIds: string[] }) => {
  const respond = props.respond;
  if (!respond) return;
  turn?.abort();
  const controller = new AbortController();
  turn = controller;
  // This turn's own copy of the thread: later messages build on it whether or not the host applies every update
  const thread: MultiMessage[] = [...messages.value, { id: nextId(), authorId: null, text: submission.text, at: Date.now() }];
  messages.value = thread;
  for (const id of submission.agentIds) {
    const agent = agentOf(id);
    if (!agent || controller.signal.aborted) break;
    writing.value = [id];
    let text: string;
    try {
      text = await respond(agent, thread, controller.signal);
    } catch (error) {
      // Stop is not a failure; anything else ends the turn and is handed back
      if (!controller.signal.aborted) emit('error', error, agent);
      break;
    }
    if (controller.signal.aborted) break;
    thread.push({ id: nextId(), authorId: id, text, at: Date.now() });
    messages.value = [...thread];
  }
  if (turn === controller) {
    turn = null;
    writing.value = [];
  }
};
const stop = () => {
  emit('stop');
  turn?.abort();
  turn = null;
  writing.value = [];
};
const MARKET_TABS = [
  { id: 'agents' as const, label: '智能体', icon: RiTeamLine },
  { id: 'plugins' as const, label: '插件', icon: RiStore2Line },
  { id: 'settings' as const, label: '设置', icon: RiSettings4Line },
];
/** The agents of the conversation in view that are writing now */
const speaking = computed(() => (activeConversation.value?.participantIds ?? []).filter((id) => writing.value.includes(id)));
const title = computed(() => activeConversation.value?.title ?? '新会话');

/* The day the thread opens on */
const dayLabel = computed(() => {
  const first = messages.value.find((message) => message.at !== undefined)?.at;
  if (first === undefined) return '今天';
  const day = new Date(first);
  const now = new Date();
  return day.toDateString() === now.toDateString() ? '今天' : format.date(day, 'date');
});
const ACTION = 'size-7 shrink-0 border-transparent bg-transparent text-foreground-icon-tertiary shadow-none hover:bg-background-primary-hover hover:text-foreground-icon-primary [&_svg]:size-4';
const avatarOf = (agent: { profile: AgentProfile; name: string } | null, size: number, face?: AgentProfile['face']) =>
  agent ? { shape: agent.profile.shape, face: face ?? agent.profile.face, color: agent.profile.color, label: agent.name, size } : {};
</script>

<template>
  <div :class="cx('flex w-full min-w-0 gap-3 bg-background-primary-default p-3', props.contained ? 'h-full min-h-0' : 'h-[var(--mei-template-preview-height)]')">
    <!-- Conversations -->
    <aside class="flex h-full w-[300px] shrink-0 flex-col gap-3 rounded-3xl border border-border-button-white bg-background-secondary-default p-3 shadow-sidebar" aria-label="会话列表">
      <div class="flex items-center gap-2 px-1">
        <span class="truncate text-body-medium text-text-primary">{{ props.workspace }}</span>
        <MeiButton size="small" class="ml-auto" :leading-icon="RiAddLine" @click="emit('newConversation')">新建</MeiButton>
      </div>
      <MeiInput v-model="query" aria-label="搜索会话" placeholder="搜索" :leading-icon="RiSearchLine" field-class-name="rounded-full bg-background-primary-default" class="text-body-medium" />
      <ul ref="listElement" class="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 [scrollbar-width:none]">
        <li v-for="entry in listed" :key="entry.id" class="group">
          <!-- Renaming: the row becomes its name -->
          <div v-if="renaming === entry.id" class="flex items-center gap-2.5 rounded-xl bg-background-primary-active p-2">
            <MeiAgentCluster :agents="entry.participantIds.map(agentOf)" :size="36" />
            <div class="min-w-0 flex-1">
              <MeiInput v-model="renameValue" class="w-full" aria-label="会话名称" data-rename @keydown.enter.prevent="finishRename(entry)" @keydown.esc="renaming = null" />
            </div>
          </div>
          <div v-else class="relative">
            <button
              type="button"
              :aria-current="entry.id === activeId ? 'page' : undefined"
              class="flex w-full cursor-pointer items-start gap-2.5 rounded-xl p-2 pr-9 text-left outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              :class="cx(entry.id === activeId && 'bg-background-primary-active')"
              @click="activeId = entry.id"
            >
              <!-- One avatar, or the group's cluster -->
              <MeiAgentCluster :agents="entry.participantIds.map(agentOf)" :size="40" :small="22" />
              <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="flex items-center gap-1">
                  <span class="min-w-0 flex-1 truncate text-body-medium" :class="entry.unread ? 'text-text-primary' : 'text-text-secondary'">{{ entry.title }}</span>
                  <RiPinDistanceLine v-if="entry.pinned" class="size-3.5 shrink-0 text-foreground-icon-tertiary" aria-hidden="true" />
                  <span class="shrink-0 text-caption-2-medium text-foreground-icon-quaternary">{{ entry.lastAt }}</span>
                </span>
                <span class="truncate text-caption-1-regular text-text-tertiary">{{ entry.lastMessage }}</span>
              </span>
            </button>
            <!-- The row's compact menu, shown when the row is hovered or focused -->
            <div class="absolute top-1.5 right-1.5 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100">
              <MeiConversationMenu
                :conversation="entry"
                @pin="emit('pin', $event)"
                @rename="startRename"
                @edit-group="editGroup"
                @remove="emit('remove', $event)"
              />
            </div>
          </div>
        </li>
      </ul>
    </aside>

    <!-- The conversation -->
    <div class="flex h-full min-w-0 flex-1 flex-col gap-3 overflow-hidden rounded-3xl border border-border-button-white bg-background-secondary-default p-3 shadow-sidebar" :aria-label="title">
      <header class="flex items-center gap-2 px-1">
        <div class="flex min-w-0 flex-1 items-center gap-2.5">
          <!-- One avatar, or the group's cluster, small -->
          <MeiAgentCluster :agents="participants" :size="32" :small="18" />
          <div class="flex min-w-0 flex-1 flex-col gap-0.5">
            <h1 class="truncate text-title-2-medium text-text-primary">{{ title }}</h1>
            <p class="truncate text-caption-1-regular text-text-tertiary">{{ participants.map((agent) => agent!.name).join('、') || '在下方选择智能体开始对话' }}</p>
          </div>
        </div>
        <MeiIconButton :icon="RiFileCopyLine" aria-label="复制会话" :disabled="!activeConversation" @click="activeConversation && emit('copy', activeConversation)" />
        <MeiConversationMenu
          v-if="activeConversation"
          :conversation="activeConversation"
          variant="button"
          @pin="emit('pin', $event)"
          @rename="startRename"
          @edit-group="editGroup"
          @remove="emit('remove', $event)"
        />
      </header>

      <!-- Who is in it: a group's agents arrive one after another -->
      <div v-if="participants.length > 1" class="flex items-center justify-center gap-1" aria-label="参与成员">
        <span
          v-for="agent in participants"
          :key="agent!.id"
          class="mei-agent-arrive"
          :class="cx(entered.includes(agent!.id) && 'mei-agent-arrived', (speaking.includes(agent!.id)) && 'mei-agent-speaking')"
          :style="{ '--mei-arrive-delay': `${participants.indexOf(agent) * 0.14}s` }"
        >
          <MeiAgentAvatar :shape="agent!.profile.shape" :face="speaking.includes(agent!.id) ? 'thinking' : agent!.profile.face" :color="agent!.profile.color" :size="40" :talking="speaking.includes(agent!.id)" :label="agent!.name" />
        </span>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]">
        <div class="flex flex-col gap-4 px-2 pb-3">
          <!-- The day the thread opens on -->
          <div v-if="messages.length" class="flex justify-center">
            <span class="rounded-full bg-background-primary-default px-2.5 py-0.5 text-caption-1-medium text-text-secondary">{{ dayLabel }}</span>
          </div>
          <div v-for="message in messages" :key="message.id" class="group/message flex items-start gap-2.5" :class="message.authorId === null && 'flex-row-reverse'">
            <MeiAgentAvatar v-if="agentOf(message.authorId)" v-bind="avatarOf(agentOf(message.authorId), 32, message.streaming ? 'thinking' : undefined)" :animated="false" />
            <span v-else class="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-100 text-caption-1-semibold text-accent-700">你</span>
            <div class="flex min-w-0 max-w-[78%] flex-col gap-0.5" :class="message.authorId === null && 'items-end'">
              <span class="flex items-baseline gap-2 text-caption-1-medium text-text-tertiary">
                <span>{{ agentOf(message.authorId)?.name ?? '你' }}</span>
                <span v-if="message.at">{{ format.date(message.at, 'time') }}</span>
              </span>
              <p class="rounded-2xl px-3.5 py-2.5 text-body-regular text-text-primary" :class="message.authorId === null ? 'bg-accent-500 text-white' : 'bg-background-primary-default'">{{ message.text }}</p>
              <!-- What to make of an agent's reply: shown when the message is hovered -->
              <div v-if="message.authorId !== null && !message.streaming" class="flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-focus-within/message:opacity-100 group-hover/message:opacity-100" role="group" aria-label="消息操作">
                <MeiIconButton size="small" :class="cx(ACTION, message.feedback === 'up' && 'text-accent-600')" :icon="RiThumbUpLine" aria-label="有帮助" :aria-pressed="message.feedback === 'up'" @click="emit('feedback', message, 'up')" />
                <MeiIconButton size="small" :class="cx(ACTION, message.feedback === 'down' && 'text-accent-600')" :icon="RiThumbDownLine" aria-label="没帮助" :aria-pressed="message.feedback === 'down'" @click="emit('feedback', message, 'down')" />
                <MeiIconButton size="small" :class="ACTION" :icon="RiFileCopyLine" aria-label="复制回复" @click="emit('copyMessage', message)" />
              </div>
            </div>
          </div>
          <!-- An agent is writing -->
          <MeiAgentThinking v-if="speaking.length" variant="stars" label="思考中" />
        </div>
      </div>

      <!-- The picker: chosen agents gather here, compact -->
      <div class="flex flex-wrap items-center gap-1.5 px-1" role="group" aria-label="选择智能体">
        <button
          v-for="agent in props.agents"
          :key="agent.id"
          type="button"
          :aria-pressed="picked.includes(agent.id)"
          class="flex h-8 cursor-pointer items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 outline-none transition-[background-color,border-color,transform] duration-200 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :class="cx(picked.includes(agent.id) ? 'border-border-focus-ring bg-background-primary-active' : 'border-transparent')"
          @click="toggle(agent.id)"
        >
          <MeiAgentAvatar :shape="agent.profile.shape" :face="agent.profile.face" :color="agent.profile.color" :size="24" :animated="false" :label="agent.name" />
          <span class="text-caption-1-medium text-text-primary">{{ agent.name }}</span>
        </button>
        <MeiButton v-if="picked.length > 1" size="small" class="ml-auto" :leading-icon="RiTeamLine" @click="startGroup">发起群聊</MeiButton>
      </div>

      <div class="mx-auto w-full max-w-[720px]">
        <MeiChatComposer v-model:value="draft" :triggers="props.triggers" :working="speaking.length > 0" hide-status @submit="submit" @stop="stop" />
      </div>
    </div>

    <!-- The panel: market and settings -->
    <aside class="hidden w-[340px] shrink-0 flex-col overflow-hidden rounded-3xl border border-border-button-white bg-background-secondary-default shadow-sidebar xl:flex" aria-label="智能体市场">
      <div class="border-b border-border-button-default px-2">
        <MeiTabs v-model="marketTab" class="w-full">
          <MeiTabList aria-label="智能体市场">
            <MeiTab v-for="entry in MARKET_TABS" :key="entry.id" :value="entry.id" :icon="entry.icon">{{ entry.label }}</MeiTab>
          </MeiTabList>
        </MeiTabs>
      </div>
      <div class="min-h-0 flex-1 overflow-auto p-3">
        <template v-if="marketTab === 'agents'">
          <p class="mb-2 px-1 text-caption-1-regular text-text-tertiary">你的智能体</p>
          <ul class="flex flex-col gap-1">
            <li v-for="agent in props.agents" :key="agent.id">
              <button type="button" class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-2 text-left outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring" @click="emit('openEditor', agent); editorOpen = true">
                <MeiAgentAvatar :shape="agent.profile.shape" :face="agent.profile.face" :color="agent.profile.color" :size="36" :animated="false" :label="agent.name" />
                <span class="flex min-w-0 flex-1 flex-col">
                  <span class="truncate text-body-medium text-text-primary">{{ agent.name }}</span>
                  <span class="truncate text-caption-1-regular text-text-tertiary">{{ agent.tagline }}</span>
                </span>
              </button>
            </li>
          </ul>
          <MeiButton variant="secondary" class="mt-3 w-full" :leading-icon="RiAddLine" @click="emit('openEditor', null); editorOpen = true">新建智能体</MeiButton>
        </template>
        <template v-else-if="marketTab === 'plugins'">
          <ul class="flex flex-col gap-1">
            <li v-for="plugin in ['联网搜索', '代码运行器', '日历', '文件箱', '邮箱']" :key="plugin" class="flex items-center gap-2.5 rounded-xl bg-background-primary-default p-2.5">
              <span class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-background-secondary-default text-foreground-icon-secondary"><RiStore2Line class="size-4" aria-hidden="true" /></span>
              <span class="min-w-0 flex-1 truncate text-body-medium text-text-primary">{{ plugin }}</span>
              <MeiButton size="xs" variant="secondary">添加</MeiButton>
            </li>
          </ul>
        </template>
        <template v-else>
          <p class="px-1 text-caption-1-regular text-text-tertiary">工作区设置：响应服务、浏览器保存和主题。</p>
          <p class="mt-4 mb-2 px-1 text-caption-1-medium text-text-secondary">主题</p>
          <MeiSegmentedControl v-model="theme" class="w-full" aria-label="主题">
            <MeiSegmentedControlItem id="light" class="flex-1">浅色</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="dark" class="flex-1">深色</MeiSegmentedControlItem>
            <MeiSegmentedControlItem id="system" class="flex-1">跟随系统</MeiSegmentedControlItem>
          </MeiSegmentedControl>
        </template>
      </div>
    </aside>

    <!-- The agent editor -->
    <MeiDrawer v-model:open="editorOpen" placement="end" size="sm" aria-label="编辑智能体" class-name="p-3">
      <div class="h-full">
        <MeiAgentCreator :profile="editing?.profile" show-close @close="editorOpen = false" />
      </div>
    </MeiDrawer>

    <!-- Edit a group: its name and who is in it -->
    <MeiModal :open="group !== null" size="sm" aria-label="编辑群组" @update:open="(open) => { if (!open) group = null; }">
      <MeiModalHeader title="编辑群组" :description="group?.title" />
      <MeiModalBody>
        <div class="flex flex-col gap-4">
          <MeiInput v-model="groupTitle" class="w-full" label="名称" placeholder="群组名称" />
          <div class="flex flex-col gap-1.5">
            <p class="text-body-medium text-foreground-icon-secondary">成员</p>
            <label v-for="agent in props.agents" :key="agent.id" class="flex cursor-pointer items-center gap-2.5 rounded-xl px-2 py-1.5 outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-within:ring-2 focus-within:ring-border-focus-ring">
              <MeiCheckbox :aria-label="agent.name" :is-selected="groupMembers.includes(agent.id)" @change="(selected) => toggleMember(agent.id, Boolean(selected))" />
              <MeiAgentAvatar :shape="agent.profile.shape" :face="agent.profile.face" :color="agent.profile.color" :size="24" :animated="false" :label="agent.name" />
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate text-body-medium text-text-primary">{{ agent.name }}</span>
                <span class="truncate text-caption-1-regular text-text-tertiary">{{ agent.tagline }}</span>
              </span>
            </label>
          </div>
        </div>
      </MeiModalBody>
      <MeiModalFooter>
        <MeiButton variant="secondary" size="small" @click="group = null">取消</MeiButton>
        <MeiButton size="small" :disabled="!groupValid" @click="saveGroup">保存</MeiButton>
      </MeiModalFooter>
    </MeiModal>
  </div>
</template>
