<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's AI Chat.
 *
 * A coding agent's chat screen, the way a code editor's assistant looks:
 * the agent sidebar (repositories, recent chats), the thread of turns with
 * the working line while it thinks, the two-row composer with its status
 * bar, and the side panel that switches between the changes the agent made,
 * a code view and a browser preview.
 *
 *   const turns = [{ id: 't1', role: 'user', text: '更新深色模式令牌。' }];
 *   <MeiAiChat :title="tokens" :turns="turns" :changes="changes" :code="css" code-path="tokens.css" :working="working" @send="run" @stop="stop" />
 *
 * The template draws what it is given and says what happened: `send` carries
 * the prompt as text (tokens in their codec form), `stop` that the agent
 * should be interrupted, `openChange` which file was pressed. Streaming a
 * reply is the host's: append turns with `streaming` set.
 */
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { TokenInputValue } from '@/base/token-input/token-input-model';
import type { TokenTrigger } from '@/base/token-input/token-input-engine';
import type { ComposerPermission, ModelProvider } from '@/blocks/composer/composer-types';
import type { ComposerSubmit } from '@/blocks/composer/mei-composer.vue';
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';
import type { AiSidebarAction, AiSidebarChat, AiSidebarRepo } from './mei-ai-sidebar.vue';
import { RiAddLine, RiCodeSSlashLine, RiChromeLine, RiFileCodeLine, RiFileReduceLine, RiSparkling2Line } from '@/icons/generated/index';

export interface AiChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** Still arriving. */
  streaming?: boolean;
  /** When it was sent, for the hover timestamp. */
  at?: number;
}

export interface AiChatChange {
  path: string;
  kind: 'added' | 'modified' | 'removed';
  /** Lines added and removed. */
  added?: number;
  removed?: number;
}

export interface AiChatProps {
  title?: string;
  crumbs?: PageHeaderCrumb[];
  workspace?: string;
  repos?: AiSidebarRepo[];
  activeChatId?: string | null;
  planName?: string;
  planUsed?: number;
  turns?: AiChatTurn[];
  working?: boolean;
  changes?: AiChatChange[];
  code?: string;
  codePath?: string;
  /** A page to show in the preview tab; without it the tab says there is nothing to preview. */
  previewSrc?: string;
  tab?: string;
  defaultTab?: string;
  branch?: string;
  project?: string;
  projects?: string[];
  context?: number;
  model?: string;
  effort?: number;
  permission?: ComposerPermission;
  providers?: ModelProvider[];
  triggers?: TokenTrigger[];
  contained?: boolean;
}

export const AI_CHAT_REPOS: AiSidebarRepo[] = [
  {
    name: 'MeiUI',
    chats: [
      { id: 'c1', title: '深色模式令牌', time: '刚刚' },
      { id: 'c2', title: '输入框附件队列', time: '3小时前' },
      { id: 'c3', title: '雷达图卡片悬停', time: '昨天' },
    ],
  },
  {
    name: '设计令牌库',
    chats: [
      { id: 'c4', title: '卡片圆角梯度', time: '星期一' },
      { id: 'c5', title: '图表配色对比度', time: '星期二' },
    ],
  },
  {
    name: '官网',
    chats: [{ id: 'c6', title: '首页首屏着色特效', time: '上周' }],
  },
];

export const AI_CHAT_TURNS: AiChatTurn[] = [
  {
    id: 't1',
    role: 'user',
    text: '更新深色模式的颜色令牌，并在组件注册表里加一个可复用的主题切换组件。完成后跑一遍代码检查和生产构建。',
    at: Date.now() - 1000 * 60 * 9,
  },
  {
    id: 't2',
    role: 'assistant',
    text: '我先看了令牌表。深色值就和浅色值放在一起，所以切换组件只需要改根节点上的类名，其它地方都不用动。\n\n计划如下：\n1. 把深色模式的表面色阶提高一级，让卡片从页面背景里分出来。\n2. 把切换组件注册为一个独立的主题区块。\n3. 跑一遍代码检查和生产构建。',
    at: Date.now() - 1000 * 60 * 8,
  },
  {
    id: 't3',
    role: 'user',
    text: '可以。图表配色先不动，只改表面。',
    at: Date.now() - 1000 * 60 * 6,
  },
  {
    id: 't4',
    role: 'assistant',
    text: '完成。改了三个文件，图表配色没有动。\n\n代码检查无问题，生产构建通过，耗时 41 秒。主题切换用 300 毫秒的淡入淡出过渡，并且会遵循系统的「减弱动态效果」设置。',
    at: Date.now() - 1000 * 60 * 5,
  },
];

export const AI_CHAT_CHANGES: AiChatChange[] = [
  { path: 'src/styles/theme.css', kind: 'modified', added: 18, removed: 11 },
  { path: 'src/blocks/theme/mei-theme-toggle.vue', kind: 'added', added: 96, removed: 0 },
  { path: 'src/blocks/theme/index.ts', kind: 'modified', added: 3, removed: 1 },
  { path: 'src/blocks/theme/legacy-toggle.ts', kind: 'removed', added: 0, removed: 42 },
];

// check-copy:ignore
export const AI_CHAT_CODE = `/* 深色表面：比之前高一级，让卡片从页面背景里分出来 */
.dark {
  --color-background-primary-default: var(--color-neutral-900);
  --color-background-secondary-default: var(--color-neutral-800);
  --color-background-primary-hover: color-mix(in oklab, var(--color-neutral-700) 70%, transparent);
  --color-background-primary-active: var(--color-neutral-700);
  --color-foreground-full: var(--color-neutral-800);
  --color-text-primary: var(--color-neutral-50);
  --color-text-secondary: var(--color-neutral-300);
  --color-text-tertiary: var(--color-neutral-500);
  --color-border-button-default: var(--color-neutral-700);
}

/* 切换组件本身：根节点上加一个类，短暂淡入淡出；系统开启「减弱动态效果」时不做动画 */
export function applyTheme(mode: 'light' | 'dark') {
  const root = document.documentElement;
  root.classList.toggle('dark', mode === 'dark');
  root.style.colorScheme = mode;
}`;
</script>

<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiAgentMessage from '@/templates/chat-starter/mei-agent-chat-message.vue';
import MeiAgentThinking from '@/blocks/agent-thinking/mei-agent-thinking.vue';
import MeiComposerPanel from '@/blocks/composer/mei-composer-panel.vue';
import { RiCheckboxCircleLine, RiCloseLine, RiFileList3Line } from '@/icons/generated/index';
import type { IconComponent } from '@/icons/create-icon';
import MeiAiSidebar from './mei-ai-sidebar.vue';
import MeiAiWorkspace from './mei-ai-workspace.vue';

defineOptions({ name: 'MeiAiChat' });

const props = withDefaults(defineProps<AiChatProps>(), {
  title: undefined,
  crumbs: () => [],
  workspace: '星辰科技',
  repos: () => AI_CHAT_REPOS,
  activeChatId: 'c1',
  planName: '专业版',
  planUsed: 0.42,
  turns: () => AI_CHAT_TURNS,
  working: false,
  changes: () => AI_CHAT_CHANGES,
  code: () => AI_CHAT_CODE,
  codePath: 'theme.css',
  previewSrc: undefined,
  tab: undefined,
  defaultTab: 'changes',
  branch: '主干',
  project: 'MeiUI',
  projects: () => ['MeiUI', '设计令牌库', '官网'],
  context: 62,
  model: undefined,
  effort: undefined,
  permission: undefined,
  providers: undefined,
  triggers: () => [],
  contained: false,
});
const emit = defineEmits<{
  send: [submission: ComposerSubmit];
  stop: [];
  /** The "新对话" button in the header: a host starts a chat of its own. */
  newChat: [];
  selectChat: [chat: AiSidebarChat, repo: string];
  action: [action: AiSidebarAction];
  upgrade: [];
  openChange: [change: AiChatChange];
  acceptChanges: [];
  discardChanges: [];
  'update:tab': [id: string];
  tabChange: [id: string];
  navigate: [crumb: PageHeaderCrumb];
}>();

const title = computed(() => props.title ?? '深色模式令牌');
const draft = shallowRef<TokenInputValue | undefined>();
const TABS = [
  { id: 'changes', label: '更改', icon: RiFileList3Line },
  { id: 'code', label: '代码', icon: RiCodeSSlashLine },
  { id: 'preview', label: '预览', icon: RiChromeLine },
];
const KIND: Record<AiChatChange['kind'], { icon: IconComponent; added: string; removed: string; label: string }> = {
  added: { icon: RiFileCodeLine, added: 'text-lime-600 dark:text-lime-400', removed: '', label: '新增' },
  modified: { icon: RiFileCodeLine, added: 'text-lime-600 dark:text-lime-400', removed: 'text-rose-500', label: '修改' },
  removed: { icon: RiFileReduceLine, added: '', removed: 'text-rose-500', label: '删除' },
};
const totals = computed(() => ({
  added: props.changes.reduce((sum, change) => sum + (change.added ?? 0), 0),
  removed: props.changes.reduce((sum, change) => sum + (change.removed ?? 0), 0),
}));
const codeLines = computed(() => props.code.split('\n'));
/* Copying the code: the word changes for a moment, then changes back */
const copied = ref(false);
let copiedTimer: ReturnType<typeof setTimeout> | undefined;
const copyCode = async () => {
  try {
    await navigator.clipboard?.writeText(props.code);
    copied.value = true;
    clearTimeout(copiedTimer);
    copiedTimer = setTimeout(() => (copied.value = false), 1600);
  } catch {
    // The browser said no (no permission, no secure context): the code stays there to copy by hand
  }
};
</script>

<template>
  <MeiAiWorkspace
    :title="title"
    :crumbs="props.crumbs"
    :tabs="TABS"
    :tab="props.tab"
    :default-tab="props.defaultTab"
    :contained="props.contained"
    @update:tab="emit('update:tab', $event)"
    @tab-change="emit('tabChange', $event)"
    @navigate="emit('navigate', $event)"
  >
    <template #sidebar="{ mobile }">
      <MeiAiSidebar
        :workspace="props.workspace"
        :repos="props.repos"
        :active-chat-id="props.activeChatId"
        :plan-name="props.planName"
        :plan-used="props.planUsed"
        :mobile="Boolean(mobile)"
        @select-chat="(chat, repo) => emit('selectChat', chat, repo)"
        @action="emit('action', $event)"
        @upgrade="emit('upgrade')"
      />
    </template>

    <template #actions>
      <MeiButton size="small" variant="secondary" :leading-icon="RiSparkling2Line" @click="emit('newChat')">新对话</MeiButton>
    </template>

    <template #thread>
      <div class="mx-auto flex w-full max-w-[720px] flex-col gap-4 px-2 pb-4">
        <MeiAgentMessage v-for="turn in props.turns" :key="turn.id" :role="turn.role" :text="turn.text" :streaming="turn.streaming" :at="turn.at" />
        <!-- Working: the line that says so, and what the agent is up to -->
        <MeiAgentThinking v-if="props.working && !props.turns.some((turn) => turn.streaming)" variant="infinity" label="处理中" />
      </div>
    </template>

    <template #composer>
      <div class="mx-auto w-full max-w-[720px]">
        <MeiComposerPanel
          v-model:value="draft"
          :working="props.working"
          :triggers="props.triggers"
          :branch="props.branch"
          :project="props.project"
          :projects="props.projects"
          :context="props.context"
          :model="props.model"
          :effort="props.effort"
          :permission="props.permission"
          :providers="props.providers"
          aria-label="消息"
          @submit="emit('send', $event)"
          @stop="emit('stop')"
        />
      </div>
    </template>

    <template #panel="{ tab: current }">
      <!-- What the agent changed -->
      <div v-if="current === 'changes'" class="flex flex-col gap-2 p-3">
        <div class="flex items-center justify-between px-1">
          <p class="text-body-medium text-foreground-icon-secondary">
            {{ props.changes.length }} 个文件
            <span class="tabular-nums text-lime-600 dark:text-lime-400">+{{ totals.added }}</span>
            <span class="tabular-nums text-rose-500">−{{ totals.removed }}</span>
          </p>
          <div class="flex items-center gap-1">
            <MeiButton size="xs" variant="ghost" :leading-icon="RiCloseLine" @click="emit('discardChanges')">放弃</MeiButton>
            <MeiButton size="xs" :leading-icon="RiCheckboxCircleLine" @click="emit('acceptChanges')">接受</MeiButton>
          </div>
        </div>
        <ul class="flex flex-col gap-1">
          <li v-for="change in props.changes" :key="change.path">
            <button
              type="button"
              class="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              @click="emit('openChange', change)"
            >
              <component :is="KIND[change.kind].icon" class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
              <span class="min-w-0 flex-1 truncate font-mono text-[12px] text-text-primary">{{ change.path }}</span>
              <span class="shrink-0 text-caption-1-medium tabular-nums" :class="KIND[change.kind].added">{{ change.added ? `+${change.added}` : '' }}</span>
              <span class="shrink-0 text-caption-1-medium tabular-nums" :class="KIND[change.kind].removed">{{ change.removed ? `−${change.removed}` : '' }}</span>
            </button>
          </li>
        </ul>
      </div>

      <!-- One file's code -->
      <div v-else-if="current === 'code'" class="flex flex-col">
        <div class="sticky top-0 flex items-center gap-2 border-b border-border-button-default bg-background-secondary-default px-3 py-2">
          <RiFileCodeLine class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="min-w-0 flex-1 truncate font-mono text-[12px] text-text-secondary">{{ props.codePath }}</span>
          <button
            type="button"
            class="cursor-pointer rounded-md px-2 py-0.5 text-caption-1-medium text-text-secondary outline-none transition-colors hover:bg-background-primary-hover hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            @click="copyCode"
          >
            {{ copied ? '已复制' : '复制' }}
          </button>
        </div>
        <pre class="overflow-x-auto p-3 font-mono text-[12px] leading-5 text-text-primary"><code><span v-for="(line, index) in codeLines" :key="index" class="block"><span class="mr-4 inline-block w-6 text-right text-foreground-icon-quaternary select-none">{{ index + 1 }}</span>{{ line }}</span></code></pre>
      </div>

      <!-- The page as it would run -->
      <div v-else class="flex h-full flex-col">
        <div v-if="props.previewSrc" class="min-h-0 flex-1">
          <iframe :src="props.previewSrc" title="预览" class="size-full border-0" sandbox="allow-scripts allow-same-origin" />
        </div>
        <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          <RiChromeLine class="size-8 text-foreground-icon-quaternary" aria-hidden="true" />
          <p class="text-body-regular text-text-tertiary">暂无可预览的内容。智能体改动页面后，预览会显示在这里。</p>
        </div>
      </div>
    </template>
  </MeiAiWorkspace>
</template>
