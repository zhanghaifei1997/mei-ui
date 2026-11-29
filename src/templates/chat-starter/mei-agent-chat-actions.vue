<script lang="ts">
/**
 * Ported from BoardUI 'components/application/agent-chat/agent-chat-actions.tsx' (MIT).
 *
 * The controls in the top right of the chat surface: share the open chat, and
 * a menu of the actions that apply to it.
 *
 * Every entry does something the starter can actually do — copy, download,
 * mark, delete. Nothing here is a placeholder waiting on a backend, because a
 * control that looks live and does nothing is worse than no control. A host
 * with no local history hides the export entry with `show-export="false"`.
 */
export interface AgentChatActionsProps {
  /** Plain-text transcript of the open chat, for share and copy. */
  transcript: string;
  /** No chat open yet, so there is nothing to act on. */
  disabled?: boolean;
  /** `false` hides "导出对话" in the menu and the share button. Default true. */
  showExport?: boolean;
  /** Whether the open chat is marked unread: the menu offers the other state. */
  unread?: boolean;
}

/** MeiDropdownTrigger is itself the button, so both controls share plain classes
 *  rather than wrapping an MeiIconButton (which would nest one button in another). */
const ACTION_BUTTON = [
  'inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md',
  'text-foreground-icon-secondary transition-colors duration-150 ease',
  'hover:bg-background-primary-hover hover:text-foreground-icon-primary',
  'disabled:cursor-not-allowed disabled:opacity-40',
].join(' ');
</script>

<script setup lang="ts">
import { computed, onUnmounted, ref, useAttrs, watch } from 'vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { RiCheckLine, RiMoreFill, RiUploadLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentChatActions', inheritAttrs: false });

const props = withDefaults(defineProps<AgentChatActionsProps>(), { disabled: false, showExport: true, unread: false });
const emit = defineEmits<{ export: []; toggleUnread: []; delete: [] }>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const menuOpen = ref(false);
const shared = ref(false);
let sharedTimer: ReturnType<typeof setTimeout> | undefined;
// The check mark gives way to the share icon again after a moment
watch(shared, (value) => {
  clearTimeout(sharedTimer);
  if (value) sharedTimer = setTimeout(() => (shared.value = false), 1600);
});
onUnmounted(() => clearTimeout(sharedTimer));

const share = async () => {
  if (!props.transcript) return;
  // The Web Share sheet where the browser has one, the clipboard everywhere
  // else. Both leave the transcript on the device.
  try {
    if (navigator.share) {
      await navigator.share({ text: props.transcript });
      return;
    }
    await navigator.clipboard.writeText(props.transcript);
    shared.value = true;
  } catch {
    // A dismissed share sheet and a refused clipboard both land here, and
    // neither is worth interrupting the reader over.
  }
};

// The menu closes first, so the action runs after the panel has started to leave
const choose = (action: () => void) => {
  menuOpen.value = false;
  action();
};
</script>

<template>
  <div v-bind="restAttrs" :class="cx('flex shrink-0 items-center gap-0.5', attrs.class as string | undefined)">
    <button
      v-if="props.showExport"
      type="button"
      :disabled="disabled"
      :aria-label="shared ? '已复制对话内容' : '分享对话'"
      :title="shared ? '已复制对话内容' : '分享对话'"
      :class="ACTION_BUTTON"
      @click="share"
    >
      <RiCheckLine v-if="shared" class="size-[18px] shrink-0" aria-hidden="true" />
      <RiUploadLine v-else class="size-[18px] shrink-0" aria-hidden="true" />
    </button>

    <MeiDropdown v-model:is-open="menuOpen">
      <MeiDropdownTrigger
        aria-label="对话的更多操作"
        :is-disabled="disabled"
        :class="cx(ACTION_BUTTON, menuOpen && 'bg-background-primary-hover text-text-primary')"
      >
        <RiMoreFill class="size-[18px] shrink-0" aria-hidden="true" />
      </MeiDropdownTrigger>

      <MeiDropdownPopover aria-label="对话的更多操作" placement="bottom end" panel-class-name="w-[190px] p-2">
        <MeiDropdownGroup>
          <MeiDropdownItem v-if="props.showExport" class="px-2 py-1.5" @select="choose(() => emit('export'))">
            <span class="truncate text-body-medium whitespace-nowrap text-text-primary">导出对话</span>
          </MeiDropdownItem>
          <MeiDropdownItem class="px-2 py-1.5" @select="choose(() => emit('toggleUnread'))">
            <span class="truncate text-body-medium whitespace-nowrap text-text-primary">{{ props.unread ? '标为已读' : '标为未读' }}</span>
          </MeiDropdownItem>
          <MeiDropdownItem class="px-2 py-1.5" @select="choose(() => emit('delete'))">
            <span class="truncate text-body-medium whitespace-nowrap text-text-error-primary">删除对话</span>
          </MeiDropdownItem>
        </MeiDropdownGroup>
      </MeiDropdownPopover>
    </MeiDropdown>
  </div>
</template>
