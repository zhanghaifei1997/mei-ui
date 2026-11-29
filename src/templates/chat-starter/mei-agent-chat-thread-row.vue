<script lang="ts">
/**
 * Ported from BoardUI 'components/application/agent-chat/agent-chat-history.tsx' (`ThreadRow`, `RowMenu`, MIT).
 * One chat in the history rail: its title, an unread dot, its age — and, on
 * hover or keyboard focus, the "…" menu that takes the age's place.
 */
import type { ChatThreadSummary } from './chat-starter-types';

export interface AgentChatThreadRowProps {
  thread: ChatThreadSummary;
  active: boolean;
  /** Disables switching mid-stream, which would strand the running response. */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from 'vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { RiMore2Fill } from '@/icons/generated/index';
import { useFormat } from '@/foundations/format';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentChatThreadRow' });

const props = withDefaults(defineProps<AgentChatThreadRowProps>(), { disabled: false });
const emit = defineEmits<{ select: [id: string]; rename: [id: string, title: string]; toggleUnread: [id: string]; delete: [id: string] }>();
// A thread's title is the visitor's own text and is shown as it is.
const format = useFormat();

const menuOpen = ref(false);
const renaming = ref(false);
const draft = ref(props.thread.title);
const inputRef = shallowRef<HTMLInputElement | null>(null);

watch(renaming, async (value) => {
  if (!value) return;
  await nextTick();
  inputRef.value?.focus();
  inputRef.value?.select();
});

const commit = () => {
  const next = draft.value.trim();
  if (next && next !== props.thread.title) emit('rename', props.thread.id, next);
  renaming.value = false;
};

const onKeyDown = (event: KeyboardEvent) => {
  // An IME's Enter confirms its candidate; only a plain Enter commits
  if (event.key === 'Enter' && !event.isComposing) {
    event.preventDefault();
    commit();
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    draft.value = props.thread.title;
    renaming.value = false;
  }
};

const startRename = () => {
  draft.value = props.thread.title;
  renaming.value = true;
};

const rowClasses = computed(() =>
  cx(
    'group/row relative flex items-center rounded-2lg transition-colors',
    // Stepped off the rail's own surface: selection and hover share the fill,
    // so hovering previews selecting.
    props.active || menuOpen.value ? 'bg-background-secondary-hover' : 'hover:bg-background-secondary-hover',
  ),
);

/** Compact ages for a narrow badge: 刚刚, 34分钟前, 5小时前, 3天前. */
const relativeTime = (at: number) => format.relativeTime(at, Date.now());
</script>

<template>
  <div v-if="renaming" class="rounded-2lg bg-background-secondary-hover px-2 py-1.5">
    <label class="sr-only" :for="`rename-${thread.id}`">重命名对话</label>
    <input
      :id="`rename-${thread.id}`"
      ref="inputRef"
      v-model="draft"
      class="w-full bg-transparent text-body-2-regular text-text-primary outline-none"
      @keydown="onKeyDown"
      @blur="commit"
    />
  </div>

  <div v-else :class="rowClasses">
    <button
      type="button"
      :disabled="disabled"
      :aria-current="active ? 'true' : undefined"
      class="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 py-1.5 ps-2 text-start disabled:cursor-not-allowed disabled:opacity-50"
      @click="emit('select', thread.id)"
    >
      <span v-if="thread.unread" aria-label="未读" class="size-1.5 shrink-0 rounded-full bg-button-primary" />
      <span :class="cx('min-w-0 flex-1 truncate text-body-2-regular', thread.unread ? 'text-text-primary' : 'text-text-secondary')">
        {{ thread.title }}
      </span>
    </button>

    <!-- The age and the menu share one slot: the age steps aside on hover so
         the control appears in place rather than shifting the title. The two
         must never be visible together, so they are driven by one condition
         each way. `focus-visible` rather than `focus-within` is the
         load-bearing part: closing the menu with the pointer hands focus back
         to the trigger, and `focus-within` would keep the icon lit on top of
         the age that has already returned. -->
    <span class="group/slot relative flex size-7 shrink-0 items-center justify-center pe-1">
      <span
        :aria-hidden="menuOpen"
        :class="
          cx(
            'text-caption-1-regular text-text-tertiary transition-opacity',
            menuOpen ? 'opacity-0' : 'opacity-100 group-hover/row:opacity-0 group-has-[:focus-visible]/slot:opacity-0',
          )
        "
      >
        {{ relativeTime(thread.updatedAt) }}
      </span>

      <span
        :class="
          cx(
            // Nudged 1px left of the age badge's centre: the glyph reads as
            // sitting slightly right in its own box, so the optical centre and
            // the geometric one do not agree.
            'absolute inset-0 flex -translate-x-px items-center justify-center transition-opacity',
            menuOpen ? 'opacity-100' : 'opacity-0 group-hover/row:opacity-100 group-has-[:focus-visible]/slot:opacity-100',
          )
        "
      >
        <!-- MeiDropdownTrigger is itself the button, so it is styled directly —
             putting a MeiIconButton inside it would nest one button in another. -->
        <MeiDropdown v-model:is-open="menuOpen">
          <MeiDropdownTrigger
            :aria-label="`${thread.title} 的更多操作`"
            :class="
              cx(
                'inline-flex size-6 shrink-0 items-center justify-center rounded-md',
                'text-foreground-icon-secondary transition-colors duration-150 ease',
                'hover:bg-background-tertiary-default hover:text-foreground-icon-primary',
                menuOpen && 'bg-background-tertiary-default text-foreground-icon-primary',
              )
            "
          >
            <RiMore2Fill class="size-4 shrink-0" aria-hidden="true" />
          </MeiDropdownTrigger>

          <MeiDropdownPopover :aria-label="`${thread.title} 的更多操作`" placement="bottom end" panel-class-name="w-[190px] p-2">
            <MeiDropdownGroup>
              <MeiDropdownItem class="px-2 py-1.5" @select="startRename">
                <span class="truncate text-body-medium whitespace-nowrap text-text-primary">重命名</span>
              </MeiDropdownItem>
              <MeiDropdownItem class="px-2 py-1.5" @select="emit('toggleUnread', thread.id)">
                <span class="truncate text-body-medium whitespace-nowrap text-text-primary">{{ thread.unread ? '标为已读' : '标为未读' }}</span>
              </MeiDropdownItem>
              <MeiDropdownItem class="px-2 py-1.5" @select="emit('delete', thread.id)">
                <span class="truncate text-body-medium whitespace-nowrap text-text-error-primary">删除</span>
              </MeiDropdownItem>
            </MeiDropdownGroup>
          </MeiDropdownPopover>
        </MeiDropdown>
      </span>
    </span>
  </div>
</template>
