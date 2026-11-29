<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The compact menu of a conversation in the multi-agent workspace: pin or
 * unpin, rename, edit the group (a group only), delete. What each does is the
 * host's; the menu only says which conversation and what was asked.
 *
 * Internal: MeiMultiAgentChat draws it by every conversation and in the
 * heading of the one in view.
 */
import type { MultiConversation } from './mei-multi-agent-chat.vue';

export interface ConversationMenuProps {
  conversation: MultiConversation;
  /** The button's look: `icon` is the bare glyph of a row, `button` the bordered one of a heading. */
  variant?: 'icon' | 'button';
}
</script>

<script setup lang="ts">
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { RiMore2Line } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiConversationMenu' });

const props = withDefaults(defineProps<ConversationMenuProps>(), {
  variant: 'icon',
});
const emit = defineEmits<{
  pin: [conversation: MultiConversation];
  rename: [conversation: MultiConversation];
  editGroup: [conversation: MultiConversation];
  remove: [conversation: MultiConversation];
}>();

const isGroup = (conversation: MultiConversation) => conversation.participantIds.length > 1;
const TRIGGER = cx(
  'shrink-0 cursor-pointer text-foreground-icon-secondary outline-none transition-[opacity,background-color,color] duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring',
);
</script>

<template>
  <MeiDropdown>
    <MeiDropdownTrigger
      :class="cx(TRIGGER, props.variant === 'icon' ? 'flex size-6 items-center justify-center rounded-md' : 'flex size-9 items-center justify-center rounded-2lg border border-border-button-default bg-foreground-full shadow-[0_1px_2px_rgba(0,0,0,0.05)]')"
      :aria-label="`${props.conversation.title} 的操作`"
    >
      <RiMore2Line class="size-5" aria-hidden="true" />
    </MeiDropdownTrigger>
    <MeiDropdownPopover aria-label="会话操作" panel-class-name="w-[180px]">
      <MeiDropdownGroup>
        <MeiDropdownItem @select="emit('pin', props.conversation)">{{ props.conversation.pinned ? '取消置顶' : '置顶' }}</MeiDropdownItem>
        <MeiDropdownItem @select="emit('rename', props.conversation)">重命名</MeiDropdownItem>
        <MeiDropdownItem v-if="isGroup(props.conversation)" @select="emit('editGroup', props.conversation)">编辑群组</MeiDropdownItem>
        <MeiDropdownItem @select="emit('remove', props.conversation)">删除</MeiDropdownItem>
      </MeiDropdownGroup>
    </MeiDropdownPopover>
  </MeiDropdown>
</template>
