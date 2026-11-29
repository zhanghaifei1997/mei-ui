<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-tools.tsx' (`ServerMenu`, MIT).
 * Bare "…" row action — quieter than IconButton on the grey card, same
 * hover language as the sidebar rows. Opens the shared dropdown menu.
 */
export interface ServerMenuProps {
  name: string;
}
</script>

<script setup lang="ts">
import { ref } from 'vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { RiMoreFill } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiServerMenu' });

defineProps<ServerMenuProps>();
const isOpen = ref(false);

const ACTIONS = ['查看输出', '刷新工具', '移除服务器'];
</script>

<template>
  <MeiDropdown v-model:is-open="isOpen">
    <MeiDropdownTrigger
      :aria-label="`${name} 的操作`"
      :class="
        cx(
          'flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md',
          'text-foreground-icon-secondary outline-none transition-colors duration-150 ease',
          'hover:bg-background-secondary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring',
          isOpen && 'bg-background-secondary-hover',
        )
      "
    >
      <RiMoreFill class="size-4 shrink-0" aria-hidden="true" />
    </MeiDropdownTrigger>
    <MeiDropdownPopover :aria-label="`${name} 的操作`" placement="bottom end" panel-class-name="w-[180px] p-2">
      <MeiDropdownGroup>
        <MeiDropdownItem v-for="action in ACTIONS" :key="action" class="px-2 py-1.5" @select="isOpen = false">
          <span class="truncate text-body-medium whitespace-nowrap text-text-primary">{{ action }}</span>
        </MeiDropdownItem>
      </MeiDropdownGroup>
    </MeiDropdownPopover>
  </MeiDropdown>
</template>
