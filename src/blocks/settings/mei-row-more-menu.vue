<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-storage.tsx' (`RowMoreMenu`, MIT).
 * The "⋮" action: tooltip on hover, contextual menu on click — same recipe
 * as the customers table's more-menu (trigger styled as a small secondary
 * IconButton because nesting the real one would nest `<button>`s).
 *
 *   <MeiRowMoreMenu :name="file.name" />
 */
export interface RowMoreMenuProps {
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
import MeiTooltip from '@/base/tooltip/mei-tooltip.vue';
import MeiTooltipTrigger from '@/base/tooltip/mei-tooltip-trigger.vue';
import { RiDownload2Line, RiEditLine, RiFileCopyLine, RiMore2Fill } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiRowMoreMenu' });

defineProps<RowMoreMenuProps>();
const isOpen = ref(false);

const MORE_MENU_ACTIONS = [
  { icon: RiDownload2Line, label: '下载文件' },
  { icon: RiEditLine, label: '重命名' },
  { icon: RiFileCopyLine, label: '复制链接' },
];
</script>

<template>
  <MeiDropdown v-model:is-open="isOpen">
    <MeiTooltipTrigger :delay="200">
      <MeiDropdownTrigger
        :aria-label="`${name} 的更多操作`"
        :class="
          cx(
            'relative inline-flex size-8 shrink-0 items-center justify-center rounded-2lg',
            'border border-border-button-default bg-background-primary-default text-foreground-icon-primary shadow-xs',
            'transition-[background-color,border-color,box-shadow,color] duration-150 ease',
            'hover:border-border-button-hover hover:bg-background-primary-hover',
            isOpen && 'border-border-button-active bg-background-primary-active',
          )
        "
      >
        <RiMore2Fill class="size-4 shrink-0" aria-hidden="true" />
      </MeiDropdownTrigger>
      <MeiTooltip size="md">更多操作</MeiTooltip>
    </MeiTooltipTrigger>
    <MeiDropdownPopover :aria-label="`${name} 的更多操作`" placement="bottom end" panel-class-name="w-[200px] p-2">
      <MeiDropdownGroup>
        <MeiDropdownItem v-for="action in MORE_MENU_ACTIONS" :key="action.label" class="px-2 py-1.5" @select="isOpen = false">
          <component :is="action.icon" class="size-[18px] shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
          <span class="truncate text-body-medium whitespace-nowrap text-text-primary">{{ action.label }}</span>
        </MeiDropdownItem>
      </MeiDropdownGroup>
    </MeiDropdownPopover>
  </MeiDropdown>
</template>
