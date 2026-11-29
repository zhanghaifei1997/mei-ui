<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's agent sidebar.
 *
 * The navigation of an agent workspace: who is working (the workspace), a
 * quick search over the chats, the ways to start work (a new agent, an
 * automation, a custom action), the repositories with their recent chats
 * hung under them on a tree line, and the plan in use.
 *
 *   const repos = [{ name: 'MeiUI', chats: [{ id: 'c1', title: '深色模式令牌', time: '2小时前' }] }];
 *   <MeiAiSidebar :repos="repos" active-chat-id="c1" plan-name="专业版" :plan-used="0.42" @select-chat="open" @action="run" />
 *
 * Internal: the AI workspace templates use it; in a narrow layout it goes
 * into the shell's drawer.
 */
import type { IconComponent } from '@/icons/create-icon';
import { RiAddLine, RiApps2Line, RiTerminalBoxLine } from '@/icons/generated/index';

export interface AiSidebarChat {
  id: string;
  title: string;
  /** Already written out: "2小时前", "昨天". */
  time?: string;
}

export interface AiSidebarRepo {
  name: string;
  chats: AiSidebarChat[];
}

export interface AiSidebarAction {
  id: string;
  label: string;
  icon: IconComponent;
}

export interface AiSidebarProps {
  workspace?: string;
  repos?: AiSidebarRepo[];
  activeChatId?: string | null;
  /** The ways to start work; the template's own unless given. */
  actions?: AiSidebarAction[];
  planName?: string;
  /** The share of the plan's quota used, 0–1. */
  planUsed?: number;
  /** `false` hides the plan card and its "升级" button. Default true. */
  showPlan?: boolean;
  /** `false` hides the theme control. Default true. */
  showTheme?: boolean;
  /** `false` hides "帮助与支持". Default true; it emits `action` with id `support`. */
  showSupport?: boolean;
  /** `false` hides "设置". Default true; it emits `action` with id `settings`. */
  showSettings?: boolean;
  mobile?: boolean;
  ariaLabel?: string;
}

/** The template's ways to start work. */
export const AI_SIDEBAR_ACTIONS: AiSidebarAction[] = [
  { id: 'agent', label: '新建智能体', icon: RiAddLine },
  { id: 'automation', label: '自动化', icon: RiApps2Line },
  { id: 'action', label: '自定义操作', icon: RiTerminalBoxLine },
];
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiCloseButton from '@/base/buttons/mei-close-button.vue';
import MeiInput from '@/base/input/mei-input.vue';
import MeiThemeToggle from '@/blocks/theme/mei-theme-toggle.vue';
import { useFormat } from '@/foundations/format';
import { RiArrowDownSLine, RiCustomerService2Line, RiGitRepositoryLine, RiSearchLine, RiSettings4Line, RiVipCrownLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAiSidebar' });

const props = withDefaults(defineProps<AiSidebarProps>(), {
  workspace: '星辰科技',
  repos: () => [],
  activeChatId: null,
  actions: () => AI_SIDEBAR_ACTIONS,
  planName: '免费版',
  planUsed: 0,
  showPlan: true,
  showTheme: true,
  showSupport: true,
  showSettings: true,
  mobile: false,
  ariaLabel: undefined,
});
const emit = defineEmits<{
  selectChat: [chat: AiSidebarChat, repo: string];
  /** One of the `actions`, a repository, support or settings: `id` says which. */
  action: [action: AiSidebarAction];
  upgrade: [];
  close: [];
}>();
const format = useFormat();

/* The search narrows the chats by their title */
const query = ref('');
const needle = computed(() => query.value.trim().toLowerCase());
const shown = computed(() =>
  props.repos
    .map((repo) => ({ ...repo, chats: needle.value === '' ? repo.chats : repo.chats.filter((chat) => chat.title.toLowerCase().includes(needle.value)) }))
    .filter((repo) => repo.chats.length > 0),
);
const planPercent = computed(() => Math.round(Math.min(1, Math.max(0, props.planUsed)) * 100));
const fire = (id: string, label: string, icon: IconComponent) => emit('action', { id, label, icon });
const ROW = 'flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring';
const ICON = 'size-[18px] shrink-0 text-foreground-icon-primary';
const SMALL_BUTTON = 'flex size-8 cursor-pointer items-center justify-center rounded-lg text-foreground-icon-secondary outline-none transition-colors hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring';
</script>

<template>
  <aside class="flex h-full min-h-0 flex-col gap-3 rounded-3xl border border-border-button-white bg-background-secondary-default p-3 shadow-sidebar" :aria-label="props.ariaLabel ?? '智能体导航'">
    <!-- Who is working -->
    <div class="flex items-center gap-2 px-1">
      <MeiCloseButton v-if="props.mobile" aria-label="关闭导航" @click="emit('close')" />
      <div class="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-full py-1 pr-2 outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring" role="button" tabindex="0">
        <MeiAvatar size="md" color="blue" :initials="props.workspace.slice(0, 1).toUpperCase()" :alt="props.workspace" />
        <span class="truncate text-body-medium text-text-primary">{{ props.workspace }}</span>
        <RiArrowDownSLine class="ml-auto size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
      </div>
    </div>

    <MeiInput v-model="query" aria-label="快速搜索" placeholder="快速搜索" :leading-icon="RiSearchLine" field-class-name="rounded-full bg-background-primary-default" class="text-body-medium" />

    <!-- The ways to start work -->
    <nav class="flex flex-col gap-0.5" aria-label="快捷操作">
      <button v-for="action in props.actions" :key="action.id" type="button" :class="ROW" @click="emit('action', action)">
        <component :is="action.icon" :class="ICON" aria-hidden="true" />
        <span class="truncate text-body-regular text-text-primary">{{ action.label }}</span>
      </button>
    </nav>

    <!-- Repositories, their recent chats hung under them -->
    <div class="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 [scrollbar-width:none]">
      <div v-for="repo in shown" :key="repo.name" class="relative pb-2 pl-[19px]">
        <!-- The tree line the chats hang from -->
        <span class="absolute top-5 bottom-3 left-[9px] w-px bg-border-button-default" aria-hidden="true" />
        <button type="button" class="relative" :class="ROW" @click="fire(`repo:${repo.name}`, repo.name, RiGitRepositoryLine)">
          <RiGitRepositoryLine :class="ICON" aria-hidden="true" />
          <span class="truncate text-body-medium text-text-primary">{{ repo.name }}</span>
        </button>
        <button
          v-for="chat in repo.chats"
          :key="chat.id"
          type="button"
          :aria-current="chat.id === props.activeChatId ? 'page' : undefined"
          class="relative mt-0.5 flex h-8 w-full cursor-pointer items-center gap-2 rounded-xl py-1.5 pr-2 pl-3 outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :class="cx(chat.id === props.activeChatId && 'bg-background-primary-active')"
          @click="emit('selectChat', chat, repo.name)"
        >
          <!-- The elbow back to the tree line -->
          <span class="absolute top-1/2 -left-[10px] h-px w-[10px] bg-border-button-default" aria-hidden="true" />
          <span class="min-w-0 flex-1 truncate text-left text-body-regular" :class="chat.id === props.activeChatId ? 'text-text-primary' : 'text-text-secondary'">{{ chat.title }}</span>
          <span v-if="chat.time" class="shrink-0 text-caption-2-medium text-foreground-icon-quaternary">{{ chat.time }}</span>
        </button>
      </div>
      <p v-if="!shown.length" class="px-2 py-6 text-center text-caption-1-regular text-text-tertiary">还没有会话</p>
    </div>

    <!-- The plan in use -->
    <div v-if="props.showPlan" class="flex flex-col gap-2 rounded-2xl bg-background-primary-default p-3">
      <div class="flex items-center gap-2">
        <RiVipCrownLine class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
        <span class="text-body-medium text-text-primary">{{ props.planName }}</span>
        <span class="ml-auto text-caption-1-regular text-text-tertiary tabular-nums">{{ format.percent(planPercent, { maximumFractionDigits: 0 }) }}</span>
      </div>
      <div class="h-1.5 overflow-hidden rounded-full bg-background-primary-active" role="progressbar" :aria-valuenow="planPercent" aria-valuemin="0" aria-valuemax="100">
        <div class="h-full rounded-full bg-accent-500 transition-[width] duration-500" :style="{ width: `${planPercent}%` }" />
      </div>
      <MeiButton size="small" variant="secondary" class="w-full" @click="emit('upgrade')">升级</MeiButton>
    </div>

    <div v-if="props.showTheme || props.showSupport || props.showSettings" class="flex items-center justify-between px-1">
      <MeiThemeToggle v-if="props.showTheme" size="small" />
      <div class="flex items-center gap-1">
        <button v-if="props.showSupport" type="button" :class="SMALL_BUTTON" aria-label="帮助与支持" @click="fire('support', '帮助与支持', RiCustomerService2Line)">
          <RiCustomerService2Line class="size-[18px]" aria-hidden="true" />
        </button>
        <button v-if="props.showSettings" type="button" :class="SMALL_BUTTON" aria-label="设置" @click="fire('settings', '设置', RiSettings4Line)">
          <RiSettings4Line class="size-[18px]" aria-hidden="true" />
        </button>
      </div>
    </div>
  </aside>
</template>
