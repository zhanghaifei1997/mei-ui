<script lang="ts">
/**
 * Ported from BoardUI 'components/application/agent-chat/agent-chat.tsx' (MIT).
 *
 * A working chat screen: a history rail, the transcript and a composer, driven
 * by a streaming backend through `useAgentChat` — MeiUI's own contract, with
 * no dependency on a model SDK.
 *
 * Built only from free components — the free `sidebar`, AgentThinking,
 * ComposerLoader, IconButton — so the whole screen can ship in a public
 * starter without giving away anything sold as Pro. It follows the Pro AI
 * chat template's geometry (12px page frame, 16px gap, the 260px sidebar card,
 * a rounded-3xl chat surface) so a starter and a purchased template read as
 * the same product.
 *
 *   <MeiAgentChat />                                        <!-- the starter's endpoint, probed first -->
 *   <MeiAgentChat mode="demo" contained />                  <!-- scripted answers, no backend -->
 *   <MeiAgentChat :backend="createOpenAiBackend({ url: '/api/chat' })" />
 *   <MeiAgentChat :backend="streamBackend" :persist="false" :show-sidebar="false" />
 *
 * Three ways to feed it:
 *   - nothing: the built-in backend POSTs to `endpoint` (default `/api/chat`)
 *     and reads the AI SDK's UI message stream — upstream's contract, so a
 *     server written for the React starter works unchanged:
 *       GET  → `{ configured: boolean, provider?, providerLabel?, model? }`
 *       POST → a UI message stream (`result.toUIMessageStreamResponse()`)
 *   - `backend`: the host's own. `createOpenAiBackend`, `createSseBackend`
 *     and `readSse` cover most wire formats; see `agent-chat-types.ts`.
 *   - `mode="demo"`: scripted answers, for previews and tests with no backend.
 *
 * The layout answers to the width of the element it is placed in, not of the
 * window (container queries): the sidebar shows from 1024px, the history rail
 * from 1280px, so it lays out the same inside a host's window as on a page.
 *
 * Every part of the shell can be turned off or replaced — sidebar, history,
 * account menu, suggestions, export, local persistence, endpoint probing —
 * down to a transcript and a composer.
 *
 * One deliberate behaviour change from upstream: "标为未读" on the chat that
 * is open is kept (upstream flips only the stored copy, which the live thread
 * overwrites on the way out, so the mark was lost). See `activeUnread`.
 */
import { RiChatAiLine, RiDashboardLine, RiLayoutGridLine, RiLoginBoxLine, RiUserAddLine } from '@/icons/generated/index';
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { FetchLike } from './stream-backends';
import type { AgentChatBackend, AgentMessage, AgentMessagePart } from './agent-chat-types';
import type { AgentComposerSubmit } from './mei-agent-composer.vue';
import type { AgentMessageMarkdownSlot, AgentMessageToolSlot, AgentMessageActionsSlot } from './mei-agent-chat-message.vue';

export interface AgentChatProps {
  /** The UI-message-stream route of the built-in backend. Read once when the chat mounts. Default "/api/chat". */
  endpoint?: string;
  /** Headers and credentials of the built-in backend's requests (an auth token, cookies). */
  headers?: HeadersInit;
  credentials?: RequestCredentials;
  /** A fetch of the host's — one with an auth interceptor, or a mocked one in tests. */
  fetch?: FetchLike;
  /** A backend of the host's own; replaces the endpoint. See `createOpenAiBackend` / `createSseBackend`. */
  backend?: AgentChatBackend | null;
  /** Preview mode: fill the host frame's height instead of the viewport, and keep the phone nav drawer inside the frame. */
  contained?: boolean;
  /**
   * `auto` (default): the endpoint is probed first; a runtime that reports no
   * key shows setup steps, and "跳过，看演示" switches to scripted answers.
   * `demo`: always the scripted answers, for previews and tests with no backend.
   */
  mode?: 'auto' | 'demo';
  /** Sidebar rows. Default the starter's own pages; see `starterNav`. */
  navItems?: DashboardNavItem[];
  /** The account on the history rail. */
  user?: { name: string; initials: string };
  /** Prompts offered on an empty transcript. */
  suggestions?: string[];
  /** `false` hides the navigation sidebar (and the drawer button). Default true. */
  showSidebar?: boolean;
  /** The sidebar's own extras, each shown unless turned off: quick search, the theme control, "帮助与支持", "设置", the team menu. */
  showSidebarSearch?: boolean;
  showSidebarTheme?: boolean;
  showSidebarSupport?: boolean;
  showSidebarSettings?: boolean;
  showSidebarTeam?: boolean;
  /** `false` hides the account menu under the sidebar's nav. Default true. */
  showSidebarAccount?: boolean;
  /** `false` hides the history rail. Default true. */
  showHistory?: boolean;
  /** `false` hides the prompts on an empty transcript. Default true. */
  showSuggestions?: boolean;
  /** `false` hides every control that exports or shares (the download button, the share button, the menu entry). */
  showExport?: boolean;
  /** `false` hides the account strip under the history rail. */
  showAccountMenu?: boolean;
  /** `false` hides "剩余用量" in the account menu. */
  showUsage?: boolean;
  /** Keep threads in local storage (`mei-ui:agent-chat-threads`). Off for a host that keeps its chats on a server. Default true. */
  persist?: boolean;
  /** Probe the endpoint when the chat mounts, in `auto` mode. Default true. */
  probe?: boolean;
}

/** The starter's pages. `base` prefixes them — a path prefix on a hosted preview, or "" for installed routes. */
export function starterNav(base = ''): DashboardNavItem[] {
  return [
    { key: 'chat', label: '聊天', icon: RiChatAiLine, href: base || '/' },
    { key: 'dashboard', label: '仪表盘', icon: RiDashboardLine, href: `${base}/dashboard` },
    { key: 'components', label: '组件与区块', icon: RiLayoutGridLine, href: `${base}/components` },
    // Auth screens, as examples: full-page, so nothing is selected while on them.
    { key: 'login', label: '登录', icon: RiLoginBoxLine, href: `${base}/login` },
    { key: 'signup', label: '注册', icon: RiUserAddLine, href: `${base}/signup` },
  ];
}

const DEFAULT_SUGGESTIONS = ['介绍一下这个模板能做什么', '用三句话写一份产品更新', '给日程类应用起五个名字'];
/** A derived title keeps this many characters; Chinese carries about twice what a Latin title did in 48. */
const TITLE_LIMIT = 30;

function deriveTitle(messages: AgentMessage[]) {
  const firstUser = messages.find((message) => message.role === 'user');
  const text = firstUser
    ? firstUser.parts
        .filter((part) => part.type === 'text')
        .map((part) => (part as { text: string }).text)
        .join('')
        .trim()
    : '';
  if (!text) return '新对话';
  return text.length > TITLE_LIMIT ? `${text.slice(0, TITLE_LIMIT)}…` : text;
}
</script>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onMounted, onUnmounted, ref, useAttrs, watch } from 'vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiDashboardSidebar from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import MeiAgentThinking from '@/blocks/agent-thinking/mei-agent-thinking.vue';
import { RiCloseLine, RiMenuLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import { agentMessageText } from './agent-chat-types';
import { useAgentChat } from './use-agent-chat';
import { createUiMessageStreamBackend } from './stream-backends';
import { createDemoBackend } from './demo-backend';
import MeiAgentChatActions from './mei-agent-chat-actions.vue';
import MeiAgentChatHistory from './mei-agent-chat-history.vue';
import MeiAgentMessage from './mei-agent-chat-message.vue';
import MeiAgentComposer from './mei-agent-composer.vue';
import { CHAT_DEMO_STORAGE_KEY, newThreadId, orderThreads, readThreads, writeThreads } from './chat-starter-storage';
import type { StoredThread } from './chat-starter-types';

defineOptions({ name: 'MeiAgentChat', inheritAttrs: false });

const props = withDefaults(defineProps<AgentChatProps>(), {
  endpoint: '/api/chat',
  headers: undefined,
  credentials: undefined,
  fetch: undefined,
  backend: null,
  contained: false,
  mode: 'auto',
  navItems: () => starterNav(),
  user: () => ({ name: '张海', initials: '张' }),
  suggestions: () => DEFAULT_SUGGESTIONS,
  showSidebar: true,
  showSidebarSearch: true,
  showSidebarTheme: true,
  showSidebarSupport: true,
  showSidebarSettings: true,
  showSidebarTeam: true,
  showSidebarAccount: true,
  showHistory: true,
  showSuggestions: true,
  showExport: true,
  showAccountMenu: true,
  showUsage: true,
  persist: true,
  probe: true,
});
const emit = defineEmits<{
  logout: [];
  /** The backend failed for a reason other than Stop. */
  error: [error: Error];
  /** The account menu's optional rows. */
  upgrade: [];
  invite: [];
  /** The sidebar's "帮助与支持" row; a host that handles it shows its own help. */
  support: [];
  /** The sidebar's "设置" row; a host that handles it shows its own settings, otherwise MeiUI's modal opens. */
  settings: [];
}>();
const attrs = useAttrs();
// What the sidebar shows inside the chat: the nav rows plus whichever of its extras are left on.
// A host that listens for `support` / `settings` keeps those rows to itself; one that does not gets
// the sidebar's own settings modal. The listeners are read off the vnode: `attrs` does not carry
// the listeners of declared emits
const instance = getCurrentInstance();
const listens = (event: string) => typeof instance?.vnode.props?.[`on${event}`] === 'function';
const sidebarBindings = computed(() => ({
  items: props.navItems,
  selected: 'chat' as const,
  'show-search': props.showSidebarSearch,
  'show-theme-toggle': props.showSidebarTheme,
  'show-support': props.showSidebarSupport,
  'show-settings': props.showSidebarSettings,
  'show-team': props.showSidebarTeam,
  'show-user-menu': props.showSidebarAccount,
  onSupport: () => emit('support'),
  onSettings: listens('Settings') ? () => emit('settings') : undefined,
}));
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const slots = defineSlots<{
  /** Replaces the navigation sidebar. */
  sidebar?: (scope: { items: DashboardNavItem[]; selected: string }) => unknown;
  /** Replaces the history rail. */
  history?: (scope: { threads: StoredThread[]; activeId: string; disabled: boolean }) => unknown;
  /** Replaces how one message is drawn. */
  message?: (scope: { message: AgentMessage; streaming: boolean; index: number }) => unknown;
  /** Replaces the prompts on an empty transcript. */
  empty?: (scope: { suggestions: string[]; submit: (text: string) => void }) => unknown;
  composerLeading?: () => unknown;
  composerTrailing?: () => unknown;
  markdown?: (scope: AgentMessageMarkdownSlot) => unknown;
  tool?: (scope: AgentMessageToolSlot) => unknown;
  messageActions?: (scope: AgentMessageActionsSlot) => unknown;
}>();

/* ------------------------------------------------------------ backend */

/** What the runtime reported about itself, for the status row and the setup notice. */
type Runtime = {
  status: 'checking' | 'ready' | 'unconfigured';
  provider: string | null;
  /** Display name from the runtime, so the UI needs no list of its own. */
  label: string | null;
  model: string | null;
};

const READY: Runtime = { status: 'ready', provider: null, label: null, model: null };

const runtime = ref<Runtime>({ status: 'checking', provider: null, label: null, model: null });
const input = ref('');
const navOpen = ref(false);
const threads = ref<StoredThread[]>([]);
const activeId = ref('');
/** Stamped on send, so no render-time clock is read for the badge. */
const activeUpdatedAt = ref(0);
/** Set when the open thread is renamed. Without it the derived title
 *  (built from the first message) would immediately overwrite the name. */
const activeTitle = ref<string | null>(null);
/** When each message arrived, for the hover timestamp. */
const messageAt = ref<Record<string, number>>({});
/** True once the transcript is scrolled at all. */
const scrolledUnder = ref(false);
/** Whether the title and the message column actually overlap horizontally. */
const canClash = ref(false);
/** Guards the writer: before the restore runs, `threads` is empty, and
 * persisting that would erase stored history on every page load. */
const restored = ref(false);
/** The visitor skipped the key notice (or the chat runs in `mode="demo"`). */
const demoChosen = ref(props.mode === 'demo');

const scrollRef = ref<HTMLElement | null>(null);
const titleRef = ref<HTMLElement | null>(null);
const columnRef = ref<HTMLElement | null>(null);

// Only meaningful while the runtime reports no key; the moment a key exists, the real route answers.
const demoActive = computed(() => props.mode === 'demo' || (demoChosen.value && runtime.value.status === 'unconfigured'));
const demo = computed(() => props.mode === 'demo' || demoChosen.value);

// One built-in backend for good: the endpoint is read once, when the chat mounts.
const endpointBackend = createUiMessageStreamBackend({ api: props.endpoint, headers: props.headers, credentials: props.credentials, fetch: props.fetch });
const scripted = createDemoBackend();
const backend = computed<AgentChatBackend | null>(() => props.backend ?? (demoActive.value ? scripted : endpointBackend));

const { messages, status, error, sendMessage, stop } = useAgentChat({
  backend,
  onError: (cause) => emit('error', cause),
});
const busy = computed(() => status.value === 'submitted' || status.value === 'streaming');

// Reasoning models stream their thinking before any text. The indicator stays
// up until the reply has any content to show, so the transcript is never an
// empty gap while something is on its way.
const showThinking = computed(() => {
  const last = messages.value[messages.value.length - 1];
  return busy.value && (!last || last.parts.length === 0);
});

/** The open chat as plain text, for the share control. */
const transcript = computed(() =>
  messages.value
    .map((message) => `${message.role === 'user' ? '你' : '助手'}：${agentMessageText(message)}`)
    .filter((line) => !line.endsWith('：'))
    .join('\n\n'),
);

/* ------------------------------------------------------- history */

/** "标为未读" on the chat that is open. Upstream flips only the stored
 *  copy, which the live thread overwrites on the way out, so the mark was
 *  silently dropped; it lives on the live thread here so it survives. */
const activeUnread = ref(false);

// The thread being typed into is derived rather than stored, so its title
// appears as soon as the first message lands without a state round-trip.
const liveThread = computed<StoredThread | null>(() =>
  activeId.value && messages.value.length > 0
    ? {
        id: activeId.value,
        title: activeTitle.value ?? deriveTitle(messages.value),
        updatedAt: activeUpdatedAt.value,
        unread: activeUnread.value || undefined,
        messages: messages.value,
        messageAt: messageAt.value,
      }
    : null,
);

// Ordered by last message, never by what is open: selecting a thread must
// not move it, or the list reshuffles under the pointer as you browse it.
const allThreads = computed(() => {
  const rest = threads.value.filter((thread) => thread.id !== activeId.value);
  return orderThreads(liveThread.value ? [liveThread.value, ...rest] : rest);
});

const activeThread = computed(() => allThreads.value.find((thread) => thread.id === activeId.value));
const headerTitle = computed(() => activeThread.value?.title ?? '新对话');

const enterDemo = () => {
  demoChosen.value = true;
  if (!props.persist) return;
  try {
    window.localStorage.setItem(CHAT_DEMO_STORAGE_KEY, 'on');
  } catch {
    // Nothing to remember without storage.
  }
};

/** Folds the thread being left back into the stored list before switching.
 *  Its timestamp is carried over untouched, so leaving a thread never
 *  changes where it sits in the list. */
const keepLiveThread = () => {
  const live = liveThread.value;
  if (!live) return;
  threads.value = orderThreads([live, ...threads.value.filter((thread) => thread.id !== live.id)]);
};

const resetActiveThread = () => {
  activeId.value = newThreadId();
  activeUpdatedAt.value = 0;
  activeTitle.value = null;
  activeUnread.value = false;
  messageAt.value = {};
  messages.value = [];
  input.value = '';
};

const startNewChat = () => {
  if (busy.value) return;
  keepLiveThread();
  resetActiveThread();
};

const renameThread = (id: string, title: string) => {
  if (id === activeId.value) activeTitle.value = title;
  threads.value = threads.value.map((thread) => (thread.id === id ? { ...thread, title } : thread));
};

const toggleUnread = (id: string) => {
  if (id === activeId.value) {
    activeUnread.value = !activeUnread.value;
    return;
  }
  threads.value = threads.value.map((thread) => (thread.id === id ? { ...thread, unread: !thread.unread } : thread));
};

const deleteThread = (id: string) => {
  threads.value = threads.value.filter((thread) => thread.id !== id);
  // Deleting the thread you are reading leaves nothing to read, so the
  // pane opens a fresh one rather than showing a transcript with no row.
  if (id === activeId.value) resetActiveThread();
};

/** Hands the stored chats back as a file. Nothing leaves the browser: the
 *  blob is built locally and revoked straight after the click. */
const exportThreads = () => {
  if (!props.showExport || allThreads.value.length === 0) return;
  const blob = new Blob([JSON.stringify(allThreads.value, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'meiui-chats.json';
  // In the document because some browsers ignore click() on a detached
  // anchor, and revoked a tick later rather than immediately: revoking in the
  // same turn can kill the URL before the browser has read the blob.
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

const selectThread = (id: string) => {
  if (busy.value || id === activeId.value) return;
  const thread = allThreads.value.find((candidate) => candidate.id === id);
  if (!thread) return;
  keepLiveThread();
  // Reading a chat is what marks it read again.
  if (thread.unread) toggleUnread(id);
  activeId.value = id;
  activeUpdatedAt.value = thread.updatedAt;
  activeTitle.value = thread.title;
  activeUnread.value = false;
  messageAt.value = thread.messageAt ?? {};
  messages.value = thread.messages;
  input.value = '';
};

/* ------------------------------------------------------ lifecycle */

onMounted(() => {
  activeId.value = newThreadId();
  if (props.persist) {
    // Restore history, then open on a fresh thread rather than reviving the last
    // one — landing mid-conversation after a reload is more surprising than
    // useful, and the rail is right there.
    threads.value = orderThreads(readThreads());
    try {
      demoChosen.value = demoChosen.value || window.localStorage.getItem(CHAT_DEMO_STORAGE_KEY) === 'on';
    } catch {
      // Storage can be blocked; the notice simply shows again.
    }
  }
  restored.value = true;

  if (props.mode === 'demo' || props.backend) {
    runtime.value = READY;
    return;
  }
  probeRuntime();
});

let probeCancelled = false;

/** Asks the runtime what it has before the first message, so a deployment with no key renders setup steps instead of letting someone type into a dead box. */
const probeRuntime = () => {
  if (!props.probe) {
    runtime.value = READY;
    return;
  }
  const fetcher = props.fetch ?? ((resource: string | URL, init?: RequestInit) => globalThis.fetch(resource, init));
  fetcher(props.endpoint, { method: 'GET', headers: props.headers, credentials: props.credentials })
    .then((res) => (res.ok ? res.json() : null))
    .then((data: unknown) => {
      if (probeCancelled) return;
      const info = (data ?? null) as { configured?: boolean; provider?: string; providerLabel?: string; model?: string } | null;
      // Only an explicit `configured: false` means "no key". A failed or
      // unreadable probe says nothing about the key, and treating it as
      // missing would hide the composer behind setup steps for a fault that
      // has nothing to do with configuration.
      runtime.value = {
        status: info && info.configured === false ? 'unconfigured' : 'ready',
        provider: info?.provider ?? null,
        label: info?.providerLabel ?? null,
        model: info?.model ?? null,
      };
    })
    .catch(() => {
      // A failed probe shouldn't lock the composer — let the send attempt
      // surface the real error rather than guessing the cause here.
      if (!probeCancelled) runtime.value = READY;
    });
};

// Persist whenever the list settles. Held back during a stream so it is not
// rewritten on every chunk, and until the restore has run so an empty first
// render cannot clobber stored history.
watch([restored, busy, allThreads], () => {
  if (!props.persist || !restored.value || busy.value) return;
  writeThreads(allThreads.value);
});

// Arrival times come from outside Vue (they are a property of when the stream
// delivered each message), so they are recorded rather than derived.
watch(
  messages,
  (list) => {
    const unseen = list.filter((message) => messageAt.value[message.id] === undefined);
    if (unseen.length === 0) return;
    const now = Date.now();
    messageAt.value = { ...messageAt.value, ...Object.fromEntries(unseen.map((message) => [message.id, now])) };
  },
  { immediate: true },
);

// Geometry, not a breakpoint: the title is as wide as its text, so whether
// it reaches the column depends on both and has to be measured.
let measureObserver: ResizeObserver | null = null;
const measure = () => {
  const title = titleRef.value?.getBoundingClientRect();
  const column = columnRef.value?.getBoundingClientRect();
  if (!title || !column) return;
  // A 16px buffer so text never slides right up against the title.
  canClash.value = title.right + 16 > column.left;
};
watch(
  () => [messages.value.length, activeId.value],
  async () => {
    measure();
    await nextTick();
    measure();
  },
  { flush: 'post' },
);

watch([messages, busy], () => {
  scrollRef.value?.scrollTo({ top: scrollRef.value.scrollHeight, behavior: 'smooth' });
});

onMounted(() => {
  measure();
  if (scrollRef.value) {
    measureObserver = new ResizeObserver(measure);
    measureObserver.observe(scrollRef.value);
  }
});
onUnmounted(() => {
  probeCancelled = true;
  measureObserver?.disconnect();
});

/* --------------------------------------------------------- sending */

const submit = (text: string) => {
  const trimmed = text.trim();
  if (!trimmed || busy.value) return;
  activeUpdatedAt.value = Date.now();
  void sendMessage(trimmed);
  input.value = '';
};

const submitPayload = (payload: AgentComposerSubmit) => {
  if (busy.value || payload.parts.length === 0) return;
  activeUpdatedAt.value = Date.now();
  void sendMessage(payload.parts);
  input.value = '';
};

/** Asks again for the reply just given: drops it and resends what was asked. */
const regenerate = () => {
  if (busy.value || messages.value.length < 2) return;
  const lastUser = [...messages.value].reverse().find((message) => message.role === 'user');
  if (!lastUser) return;
  const kept = messages.value.slice(0, messages.value.indexOf(lastUser) + 1);
  messages.value = kept;
  const parts: AgentMessagePart[] = lastUser.parts;
  activeUpdatedAt.value = Date.now();
  void sendMessage(parts);
};

const showHistory = computed(() => runtime.value.status !== 'unconfigured' || messages.value.length > 0 || demo.value);
const showNotice = computed(() => runtime.value.status === 'unconfigured' && messages.value.length === 0 && !demo.value);

const headerClasses = computed(() =>
  cx(
    'absolute inset-x-0 top-0 z-10 flex h-12 items-center gap-2 border-b px-4 pt-[7px] transition-colors',
    // Overlaid rather than stacked above the transcript, so the scroll area
    // runs to the container's own rounded top. A rule only earns its place
    // when the text both passes under the header AND the title is wide enough
    // to be in its way; the border is always present but transparent, so
    // appearing costs no height. When it does clash the band frosts over.
    scrolledUnder.value && canClash.value ? 'border-separator-border bg-white/20 backdrop-blur-[20px] dark:bg-black/20' : 'border-transparent',
  ),
);

defineExpose({ threads: allThreads, activeId, messages, status, newChat: startNewChat, selectThread, deleteThread, regenerate });
</script>

<template>
  <div
    v-bind="restAttrs"
    :class="
      cx(
        '@container relative flex w-full gap-4 overflow-hidden bg-background-full p-3',
        props.contained ? 'h-[var(--mei-template-preview-height)] min-h-[640px]' : 'h-dvh',
        attrs.class as string | undefined,
      )
    "
  >
    <slot name="sidebar" :items="props.navItems" selected="chat">
      <MeiDashboardSidebar v-if="props.showSidebar" v-bind="sidebarBindings" class="hidden @5xl:flex" />
    </slot>

    <!-- Below 1024px of the chat's own width the sidebar rides in as an overlay drawer. -->
    <div v-if="navOpen && props.showSidebar" :class="cx(props.contained ? 'absolute' : 'fixed', 'inset-0 z-50 flex @5xl:hidden')">
      <button type="button" aria-label="关闭导航" class="absolute inset-0 cursor-pointer bg-black/40" @click="navOpen = false" />
      <div class="relative flex h-full p-3">
        <MeiDashboardSidebar mobile v-bind="sidebarBindings" class="flex" @close="navOpen = false" />
      </div>
    </div>

    <div class="relative flex min-h-0 min-w-0 flex-1 gap-3 overflow-hidden">
      <div class="relative flex h-full min-w-0 flex-1 flex-col overflow-hidden rounded-3xl bg-background-secondary-default">
        <header :class="headerClasses">
          <MeiIconButton
            v-if="props.showSidebar"
            :icon="navOpen ? RiCloseLine : RiMenuLine"
            size="small"
            :aria-label="navOpen ? '关闭导航' : '打开导航'"
            class="@5xl:hidden"
            @click="navOpen = !navOpen"
          />
          <span ref="titleRef" class="min-w-0 shrink truncate text-headline-medium text-text-primary">{{ headerTitle }}</span>

          <MeiAgentChatActions
            v-if="messages.length > 0"
            class="ms-auto"
            :transcript="transcript"
            :disabled="messages.length === 0"
            :show-export="props.showExport"
            :unread="activeUnread"
            @export="exportThreads"
            @toggle-unread="toggleUnread(activeId)"
            @delete="deleteThread(activeId)"
          />
        </header>

        <template v-if="showNotice">
          <!-- Shown when the runtime reports no provider key. Deliberately specific about
               where the key goes, because the person seeing this has usually just
               deployed and has no context for where that setting lives. -->
          <div class="flex min-h-0 flex-1 items-center justify-center p-6">
            <div class="flex max-w-md flex-col gap-3 rounded-2xl bg-background-primary-default p-6 shadow-card">
              <h2 class="text-headline-medium text-text-primary">添加 API 密钥开始使用</h2>
              <p class="text-body-regular text-text-secondary">聊天界面已经接好，只差一个模型密钥。</p>
              <ol class="flex list-decimal flex-col gap-1.5 ps-5 text-body-regular text-text-secondary">
                <li>打开部署环境的环境变量设置。</li>
                <li>
                  添加 <code class="text-text-primary">AI_API_KEY</code>，填入 OpenAI、Anthropic、DeepSeek、通义千问等任一供应商的密钥。
                </li>
                <li>重新部署。</li>
              </ol>
              <p class="text-caption-1-regular text-text-tertiary">
                本地运行？把同样的变量写进 <code>.env.local</code>，然后重启开发服务器。
              </p>
              <MeiButton class="w-full" @click="enterDemo">跳过，看演示</MeiButton>
            </div>
          </div>
        </template>

        <template v-else>
          <div ref="scrollRef" class="min-h-0 flex-1 overflow-y-auto scroll-smooth" @scroll="scrolledUnder = ($event.target as HTMLElement).scrollTop > 0">
            <div
              ref="columnRef"
              :class="
                cx(
                  'mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-[72px] pb-6',
                  // With nothing to read, the prompt sits in the middle of
                  // the empty space rather than pinned under the header.
                  messages.length === 0 && 'min-h-full justify-center',
                )
              "
            >
              <div v-if="messages.length === 0" class="flex flex-col items-center gap-4 text-center">
                <div class="flex flex-col gap-1">
                  <h2 class="text-title-2-medium text-text-primary">有什么可以帮你？</h2>
                  <p class="text-body-regular text-text-secondary">
                    {{ demoActive ? '演示模式：回答来自预设脚本，配置模型密钥后即可接入真实模型。' : `这个对话使用你自己的模型密钥。${props.persist ? '历史记录保存在本浏览器。' : ''}` }}
                  </p>
                </div>
                <slot v-if="props.showSuggestions" name="empty" :suggestions="props.suggestions" :submit="submit">
                  <div class="flex flex-wrap justify-center gap-2">
                    <button
                      v-for="suggestion in props.suggestions"
                      :key="suggestion"
                      type="button"
                      class="cursor-pointer rounded-full bg-background-primary-default px-3.5 py-2 text-body-regular text-text-secondary shadow-xs transition-colors hover:bg-background-primary-hover"
                      @click="submit(suggestion)"
                    >
                      {{ suggestion }}
                    </button>
                  </div>
                </slot>
              </div>

              <template v-for="(message, index) in messages" :key="message.id">
                <!-- An empty assistant message is the reply on its way; the indicator below says so -->
                <div v-if="message.role === 'assistant' && message.parts.length === 0" class="sr-only" role="status">正在思考…</div>
                <slot
                  v-else
                  name="message"
                  :message="message"
                  :streaming="busy && index === messages.length - 1"
                  :index="index"
                >
                  <MeiAgentMessage
                    :role="message.role"
                    :parts="message.parts"
                    :streaming="busy && index === messages.length - 1"
                    :at="messageAt[message.id]"
                    :actions="message.role === 'assistant' && index === messages.length - 1 && !busy ? ['copy', 'read', 'retry'] : ['copy', 'read']"
                    @retry="regenerate"
                  >
                    <template v-if="slots.markdown" #markdown="scope"><slot name="markdown" v-bind="scope" /></template>
                    <template v-if="slots.tool" #tool="scope"><slot name="tool" v-bind="scope" /></template>
                    <template v-if="slots.messageActions" #actions="scope"><slot name="messageActions" v-bind="scope" /></template>
                  </MeiAgentMessage>
                </slot>
              </template>

              <MeiAgentThinking v-if="showThinking" variant="wave" label="思考中" class="px-1" />

              <p v-if="error" role="alert" class="px-1 text-body-regular text-text-tertiary">
                出了点问题。请查看服务端日志后重试。<span v-if="error.message" class="text-text-secondary">（{{ error.message }}）</span>
              </p>
            </div>
          </div>

          <div class="shrink-0 px-3 pb-3">
            <div class="mx-auto w-full max-w-3xl">
              <MeiAgentComposer
                v-model="input"
                :busy="busy"
                :model="runtime.model"
                :provider="demoActive ? '演示模式' : (runtime.label ?? runtime.provider)"
                :message-count="messages.length"
                @submit="submitPayload"
                @stop="stop"
              >
                <template v-if="slots.composerLeading" #leading><slot name="composerLeading" /></template>
                <template v-if="slots.composerTrailing" #trailing><slot name="composerTrailing" /></template>
              </MeiAgentComposer>
            </div>
          </div>
        </template>
      </div>

      <slot
        v-if="showHistory && props.showHistory"
        name="history"
        :threads="allThreads"
        :active-id="activeId"
        :disabled="busy"
      >
        <MeiAgentChatHistory
          class="hidden @7xl:flex"
          :threads="allThreads"
          :active-id="activeId"
          :disabled="busy"
          :user="props.user"
          :show-export="props.showExport"
          :show-account-menu="props.showAccountMenu"
          :show-usage="props.showUsage && props.persist"
          @select="selectThread"
          @new-chat="startNewChat"
          @rename="renameThread"
          @toggle-unread="toggleUnread"
          @delete="deleteThread"
          @export="exportThreads"
          @logout="emit('logout')"
          @upgrade="emit('upgrade')"
          @invite="emit('invite')"
          @settings="emit('settings')"
        />
      </slot>
    </div>
  </div>
</template>
