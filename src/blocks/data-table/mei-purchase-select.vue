<script lang="ts">
/**
 * Ported from BoardUI 'components/application/data-table/data-table.tsx' (`PurchaseSelect`, MIT).
 * The purchase-status select of a Data Table row, with a status dot per option.
 */
import type { SelectSize } from '@/base/select/select-context';

export interface PurchaseSelectProps {
  value: 'completed' | 'waiting' | 'processing';
  name: string;
  size?: SelectSize;
}
</script>

<script setup lang="ts">
import MeiSelect from '@/base/select/mei-select.vue';
import MeiSelectItem from '@/base/select/mei-select-item.vue';
import MeiStatusDot from '@/base/badges/mei-status-dot.vue';

defineOptions({ name: 'MeiPurchaseSelect' });

withDefaults(defineProps<PurchaseSelectProps>(), { size: 'md' });
</script>

<template>
  <MeiSelect :aria-label="`${name}的购买状态`" :default-selected-key="value" :size="size" :class="size === 'sm' ? 'w-[132px]' : 'w-[142px]'">
    <MeiSelectItem id="completed" text-value="已完成">
      <MeiStatusDot color="green" />
      已完成
    </MeiSelectItem>
    <MeiSelectItem id="waiting" text-value="待处理">
      <MeiStatusDot color="yellow" />
      待处理
    </MeiSelectItem>
    <MeiSelectItem id="processing" text-value="处理中">
      <MeiStatusDot color="indigo" />
      处理中
    </MeiSelectItem>
  </MeiSelect>
</template>
