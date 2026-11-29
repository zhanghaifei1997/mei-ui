<script lang="ts">
/**
 * Ported from BoardUI 'components/application/dashboard/dashboard-user-menu.tsx' (`AccountMenuContent`, MIT).
 * The account menu's contents — users-with-access list + 添加成员/管理
 * actions — split out so other triggers (e.g. an inbox icon) can open the
 * same panel without duplicating it.
 *
 *   <MeiAccountMenuContent @select="close" />
 */
export interface AccountMenuContentProps {
  /** Called when a row or an action is pressed; the host closes the menu. */
  onSelect?: () => void;
}

type AvatarColor = 'neutral' | 'lime' | 'pink';

type UserRow = {
  initials: string;
  color: AvatarColor;
  name: string;
  isSelected?: boolean;
};

const USERS: UserRow[] = [
  { initials: '张', color: 'neutral', name: '张三' },
  { initials: '李', color: 'lime', name: '李四' },
  { initials: '王', color: 'pink', name: '王五' },
];
</script>

<script setup lang="ts">
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import { RiAddFill, RiEqualizer3Line } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAccountMenuContent' });

// Read through attrs rather than emitted: a row press calls the handler the host passed, exactly once
const props = defineProps<AccountMenuContentProps>();

const rowClasses = (isSelected: boolean | undefined) =>
  cx(
    'flex w-full cursor-pointer items-center gap-2 rounded-2lg px-2 py-1.5 text-start outline-none transition-colors',
    isSelected ? 'bg-background-primary-hover' : 'hover:bg-background-primary-hover focus-visible:bg-background-primary-hover',
  );
const select = () => props.onSelect?.();
</script>

<template>
  <!-- Users with access -->
  <div class="flex w-full flex-col gap-1 pt-1">
    <span class="px-2 text-body-medium text-text-secondary">有访问权限的成员</span>
    <div class="flex w-full flex-col gap-1">
      <button
        v-for="user in USERS"
        :key="user.name"
        type="button"
        :aria-current="user.isSelected ? 'page' : undefined"
        :class="rowClasses(user.isSelected)"
        @click="select"
      >
        <MeiAvatar size="xs" :color="user.color" :initials="user.initials" />
        <span class="truncate text-body-medium text-text-primary">{{ user.name }}</span>
      </button>
    </div>
  </div>

  <!-- Full-bleed divider, 4px from the list and the actions -->
  <div class="-mx-1 my-1 h-px bg-border-button-default" />

  <!-- Actions — 6px from the divider, the panel's edges and each other;
       the buttons' 8px radius stays concentric in the 14px panel. -->
  <div class="flex w-full items-center gap-1.5 p-0.5">
    <MeiButton variant="secondary" size="small" :leading-icon="RiAddFill" class="flex-1" @click="select">添加成员</MeiButton>
    <MeiButton variant="secondary" size="small" :leading-icon="RiEqualizer3Line" class="flex-1" @click="select">管理</MeiButton>
  </div>
</template>
