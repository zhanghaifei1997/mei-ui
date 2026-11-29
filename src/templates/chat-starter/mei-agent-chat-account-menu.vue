<script lang="ts">
/**
 * Ported from BoardUI 'components/application/agent-chat/agent-chat-history.tsx' (`AccountMenu`, MIT).
 *
 * The account switcher at the foot of the rail: avatar, name, chevron, and a
 * grouped menu built from the same pieces as the app sidebar's team card, so
 * the two read as one system.
 *
 * "剩余用量" expands in place. Its numbers are the starter's actual limits —
 * how many of the retained chats are used, and how much of the browser's
 * storage they occupy — rather than invented percentages.
 *
 * Every row either does something or is not rendered: "升级"、"邀请成员" and
 * "设置" have no behaviour of their own (what they mean is the host's to
 * decide), so they appear only when the host listens for `@upgrade`,
 * `@invite` or `@settings`.
 */
export interface AgentChatAccountMenuProps {
  threads: number;
  name?: string;
  initials?: string;
  /** `false` hides the usage block, for a host that keeps chats on its own server. Default true. */
  usage?: boolean;
}
</script>

<script setup lang="ts">
import { computed, getCurrentInstance, ref, watch } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownDivider from '@/base/dropdown/mei-dropdown-divider.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { ChevronDownSmall } from '@/foundations/icons/chevrons';
import { RiGlobalLine, RiLogoutBoxRLine, RiSendPlaneLine, RiSettings3Line, RiSpeedUpLine } from '@/icons/generated/index';
import { formatBytes } from '@/foundations/format';
import { cx } from '@/utils/cx';
import { MAX_THREADS, measureStoredBytes } from './chat-starter-storage';

defineOptions({ name: 'MeiAgentChatAccountMenu' });

const props = withDefaults(defineProps<AgentChatAccountMenuProps>(), { name: '张海', initials: '张', usage: true });
const emit = defineEmits<{ logout: []; upgrade: []; invite: []; settings: [] }>();

/** Whether something upstream is listening for the event: declared emits never reach `attrs`. */
const instance = getCurrentInstance();
const listened = (event: 'upgrade' | 'invite' | 'settings') => Boolean(instance?.vnode.props?.[`on${event[0]!.toUpperCase()}${event.slice(1)}`]);
const showsUpgrade = computed(() => listened('upgrade'));
const showsInvite = computed(() => listened('invite'));
const showsSettings = computed(() => listened('settings'));

/** The rail keeps at most this many chats, which is what makes "对话" a real
 *  quota rather than a decorative percentage. Mirrors MAX_THREADS in the shell. */
const THREAD_CAPACITY = MAX_THREADS;
/** localStorage is about 5MB in practice; enough to make the number mean something. */
const STORAGE_BUDGET_BYTES = 5 * 1024 * 1024;

const isOpen = ref(false);
const usageOpen = ref(false);
const storedBytes = ref(0);
const close = () => (isOpen.value = false);

// Closing the menu folds the usage section back up
watch(isOpen, (open) => {
  if (!open) usageOpen.value = false;
});

const chatPercent = computed(() => Math.min(100, Math.round((props.threads / THREAD_CAPACITY) * 100)));
const storagePercent = computed(() => Math.min(100, Math.round((storedBytes.value / STORAGE_BUDGET_BYTES) * 100)));

const toggleUsage = () => {
  // Measured when the section opens rather than on every render: it reads
  // localStorage, which is outside Vue and not free.
  if (!usageOpen.value) storedBytes.value = measureStoredBytes();
  usageOpen.value = !usageOpen.value;
};

const logOut = () => {
  close();
  emit('logout');
};
const choose = (event: 'upgrade' | 'invite' | 'settings') => {
  close();
  // One emit per name: the event is typed as a union, and no overload takes that
  if (event === 'upgrade') emit('upgrade');
  else if (event === 'invite') emit('invite');
  else emit('settings');
};
</script>

<template>
  <MeiDropdown v-model:is-open="isOpen">
    <MeiDropdownTrigger
      :aria-label="`${props.name} 的账号菜单`"
      :class="
        cx(
          'flex min-w-0 flex-1 items-center gap-2 rounded-2lg px-1 py-1 text-start',
          'transition-colors hover:bg-background-secondary-hover',
          isOpen && 'bg-background-secondary-hover',
        )
      "
    >
      <MeiAvatar size="sm" :initials="props.initials" color="neutral" :alt="props.name" />
      <span class="min-w-0 flex-1 truncate text-body-2-medium text-text-primary">{{ props.name }}</span>
    </MeiDropdownTrigger>

    <MeiDropdownPopover aria-label="账号菜单" placement="top start" panel-class-name="w-[248px] p-2.5" dialog-class-name="gap-[7px]">
      <MeiDropdownGroup v-if="props.usage">
        <button
          type="button"
          :aria-expanded="usageOpen"
          class="flex w-full cursor-pointer items-center gap-2 rounded-2lg px-2 py-1.5 text-start transition-colors hover:bg-background-secondary-default"
          @click="toggleUsage"
        >
          <RiSpeedUpLine class="size-[18px] shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="flex-1 truncate text-body-medium whitespace-nowrap text-text-primary">剩余用量</span>
          <ChevronDownSmall
            :class="cx('size-4 shrink-0 text-foreground-icon-secondary transition-transform duration-150', usageOpen && 'rotate-180')"
            aria-hidden="true"
          />
        </button>

        <div v-if="usageOpen" class="flex flex-col gap-1 pb-1">
          <div class="flex items-center gap-2 py-0.5 pe-2 ps-9">
            <span class="flex-1 truncate text-body-2-medium text-text-primary">对话</span>
            <span class="shrink-0 text-body-2-regular text-text-secondary">{{ props.threads }} / {{ THREAD_CAPACITY }}</span>
            <span class="w-9 shrink-0 text-end text-body-2-regular text-text-tertiary">{{ chatPercent }}%</span>
          </div>
          <div class="flex items-center gap-2 py-0.5 pe-2 ps-9">
            <span class="flex-1 truncate text-body-2-medium text-text-primary">存储</span>
            <span class="shrink-0 text-body-2-regular text-text-secondary">{{ formatBytes(storedBytes) }}</span>
            <span class="w-9 shrink-0 text-end text-body-2-regular text-text-tertiary">{{ storagePercent }}%</span>
          </div>
          <button
            v-if="showsUpgrade"
            type="button"
            class="flex w-full cursor-pointer items-center gap-2 rounded-2lg py-1 pe-2 ps-9 text-start transition-colors hover:bg-background-secondary-default"
            @click="choose('upgrade')"
          >
            <span class="flex-1 truncate text-body-2-medium whitespace-nowrap text-text-primary">升级到 Max</span>
            <RiGlobalLine class="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden="true" />
          </button>
        </div>
      </MeiDropdownGroup>

      <MeiDropdownGroup>
        <MeiDropdownItem v-if="showsInvite" class="px-2 py-1.5" @select="choose('invite')">
          <RiSendPlaneLine class="size-[18px] shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="truncate text-body-medium whitespace-nowrap text-text-primary">邀请成员</span>
        </MeiDropdownItem>
        <MeiDropdownItem v-if="showsSettings" class="px-2 py-1.5" @select="choose('settings')">
          <RiSettings3Line class="size-[18px] shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="truncate text-body-medium whitespace-nowrap text-text-primary">设置</span>
        </MeiDropdownItem>
      </MeiDropdownGroup>

      <MeiDropdownDivider v-if="props.usage || showsInvite || showsSettings" />

      <MeiDropdownGroup>
        <MeiDropdownItem class="px-2 py-1.5" @select="logOut">
          <RiLogoutBoxRLine class="size-[18px] shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="truncate text-body-medium whitespace-nowrap text-text-primary">退出登录</span>
        </MeiDropdownItem>
      </MeiDropdownGroup>
    </MeiDropdownPopover>
  </MeiDropdown>
</template>
