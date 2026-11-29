<script lang="ts">
/**
 * Ported from BoardUI 'components/application/data-table/data-table.tsx' (`RowActionButton`, `RowMoreMenu`, MIT).
 * A row's action cell: the icon buttons passed in the default slot (each with
 * its tooltip), then the "⋮" action — tooltip on hover, a contextual menu on
 * click. Its trigger is styled like the small secondary IconButton, because
 * nesting the real one would nest `<button>`s.
 *
 *   <MeiTableRowActions :name="customer.name">
 *     <MeiTooltipTrigger :delay="200">
 *       <MeiIconButton :icon="RiDeleteBin6Line" size="small" aria-label="删除" />
 *       <MeiTooltip size="md">删除</MeiTooltip>
 *     </MeiTooltipTrigger>
 *   </MeiTableRowActions>
 */
export interface TableRowActionsProps {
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
import { RiArchiveLine, RiDownload2Line, RiFileCopyLine, RiMore2Fill, RiUserLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiTableRowActions' });

defineProps<TableRowActionsProps>();
const menuOpen = ref(false);

const MORE_MENU_ACTIONS = [
  { icon: RiUserLine, label: '查看资料' },
  { icon: RiFileCopyLine, label: '复制行' },
  { icon: RiDownload2Line, label: '下载发票' },
  { icon: RiArchiveLine, label: '归档客户' },
];
</script>

<template>
  <div class="flex items-center justify-end gap-2.5">
    <slot />
    <MeiDropdown v-model:is-open="menuOpen">
      <MeiTooltipTrigger :delay="200">
        <MeiDropdownTrigger
          :aria-label="`${name}的更多操作`"
          :class="
            cx(
              'relative inline-flex size-8 shrink-0 items-center justify-center rounded-2lg',
              'border border-border-button-default bg-background-primary-default text-foreground-icon-primary shadow-xs',
              'transition-[background-color,border-color,box-shadow,color] duration-150 ease',
              'hover:border-border-button-hover hover:bg-background-primary-hover',
              menuOpen && 'border-border-button-active bg-background-primary-active',
            )
          "
        >
          <RiMore2Fill class="size-4 shrink-0" aria-hidden="true" />
        </MeiDropdownTrigger>
        <MeiTooltip size="md">更多操作</MeiTooltip>
      </MeiTooltipTrigger>
      <MeiDropdownPopover :aria-label="`${name}的更多操作`" placement="bottom end" panel-class-name="w-[220px] p-2">
        <MeiDropdownGroup>
          <MeiDropdownItem v-for="action in MORE_MENU_ACTIONS" :key="action.label" class="px-2 py-1.5" @select="menuOpen = false">
            <component :is="action.icon" class="size-[18px] shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
            <span class="truncate text-body-medium whitespace-nowrap text-text-primary">{{ action.label }}</span>
          </MeiDropdownItem>
        </MeiDropdownGroup>
      </MeiDropdownPopover>
    </MeiDropdown>
  </div>
</template>
