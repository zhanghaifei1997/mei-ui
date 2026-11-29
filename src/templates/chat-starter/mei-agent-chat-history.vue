<script lang="ts">
/**
 * Ported from BoardUI 'components/application/agent-chat/agent-chat-history.tsx' (MIT).
 *
 * The chat-history rail, a card of its own beside the chat.
 *
 * It mirrors the structure of the app sidebar — an action at the top, a
 * section label, then a list of items with a relative-time badge — so the two
 * rails read as the same system from opposite sides of the workspace.
 *
 * Threads are held by the parent. In the starter they are kept in the
 * visitor's own browser; a host that keeps its chats on a server turns the
 * usage block off (`show-usage`) and listens for the account menu's events.
 */
import type { ChatThreadSummary } from './chat-starter-types';

export interface AgentChatHistoryProps {
  threads: ChatThreadSummary[];
  activeId: string;
  /** Disables switching mid-stream, which would strand the running response. */
  disabled?: boolean;
  /** The account on the rail's footer strip. */
  user?: { name: string; initials: string };
  /** `false` hides the download button next to the account, for a host with no local history to export. */
  showExport?: boolean;
  /** `false` hides the account strip altogether. */
  showAccountMenu?: boolean;
  /** `false` hides "剩余用量" in the account menu (nothing is stored locally). */
  showUsage?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import MeiAgentChatAccountMenu from './mei-agent-chat-account-menu.vue';
import MeiAgentChatThreadRow from './mei-agent-chat-thread-row.vue';
import { RiAddLine, RiDownloadLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentChatHistory', inheritAttrs: false });

const props = withDefaults(defineProps<AgentChatHistoryProps>(), { disabled: false, user: undefined, showExport: true, showAccountMenu: true, showUsage: true });
const emit = defineEmits<{
  select: [id: string];
  newChat: [];
  rename: [id: string, title: string];
  toggleUnread: [id: string];
  delete: [id: string];
  /** Downloads the stored chats as JSON. */
  export: [];
  /** "退出登录" in the account menu. The starter has no router of its own, so the host decides what this does. */
  logout: [];
  /** The account menu's optional rows: rendered only while the host listens. */
  upgrade: [];
  invite: [];
  settings: [];
}>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const exportLabel = computed(() => (props.threads.length === 0 ? '没有可导出的对话' : `导出 ${props.threads.length} 个对话`));
</script>

<template>
  <!-- A card of its own beside the chat rather than a panel within it: same
       surface and radius as the chat card, separated by the workspace gap. -->
  <aside
    aria-label="聊天历史"
    v-bind="restAttrs"
    :class="
      cx(
        'flex h-full w-[260px] shrink-0 flex-col gap-6 overflow-hidden rounded-3xl bg-background-secondary-default p-3',
        attrs.class as string | undefined,
      )
    "
  >
    <button
      type="button"
      :disabled="disabled"
      class="flex w-full cursor-pointer items-center gap-2 rounded-2lg px-2 py-2 text-body-medium text-text-primary transition-colors hover:bg-background-secondary-hover disabled:cursor-not-allowed disabled:opacity-50"
      @click="emit('newChat')"
    >
      <RiAddLine class="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
      新对话
    </button>

    <div class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [scrollbar-width:none]">
      <p class="px-2 pb-1 text-body-2-medium text-text-tertiary">最近</p>

      <p v-if="threads.length === 0" class="px-2 text-body-2-regular text-text-tertiary">你发起的对话会显示在这里。</p>
      <template v-else>
        <MeiAgentChatThreadRow
          v-for="thread in threads"
          :key="thread.id"
          :thread="thread"
          :active="thread.id === activeId"
          :disabled="disabled"
          @select="emit('select', $event)"
          @rename="(id, title) => emit('rename', id, title)"
          @toggle-unread="emit('toggleUnread', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </div>

    <!-- The account strip along the bottom. Its trailing control downloads the
         stored chats as JSON: history lives in the visitor's own browser, and
         the one thing that premise owes them is a way to take it with them. -->
    <div v-if="showAccountMenu || showExport" class="mt-auto flex items-center gap-1 border-t border-separator-border pt-3 pe-1">
      <MeiAgentChatAccountMenu
        v-if="showAccountMenu"
        :threads="threads.length"
        :name="user?.name"
        :initials="user?.initials"
        :usage="showUsage"
        @logout="emit('logout')"
        @upgrade="emit('upgrade')"
        @invite="emit('invite')"
        @settings="emit('settings')"
      />
      <button
        v-if="showExport"
        type="button"
        :disabled="threads.length === 0"
        :aria-label="exportLabel"
        :title="exportLabel"
        class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-button-primary text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        @click="emit('export')"
      >
        <RiDownloadLine class="size-3.5 shrink-0" aria-hidden="true" />
      </button>
    </div>
  </aside>
</template>
