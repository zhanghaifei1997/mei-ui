<script lang="ts">
/**
 * Ported from BoardUI `components/base/table/table.tsx` (`TableHeader`, MIT).
 * The header of a MeiTable: one `<th>` per MeiTableColumn declared inside it,
 * in the order they are declared.
 *
 *   <MeiTableHeader>
 *     <MeiTableColumn id="name" is-row-header>姓名</MeiTableColumn>
 *     <MeiTableColumn id="role" allows-sorting>角色</MeiTableColumn>
 *   </MeiTableHeader>
 */
export interface TableHeaderProps {}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import MeiTableColumn from './mei-table-column.vue';
import { slotVNodes } from '@/utils/vnode';

defineOptions({ name: 'MeiTableHeader' });

defineProps<TableHeaderProps>();
const slots = defineSlots<{ default?: () => unknown }>();

// The columns are read off the slot, like React Aria's collection components:
// only MeiTableColumn vnodes become header cells, in the order they appear.
const columns = computed(() => slotVNodes(slots.default).filter((node) => node.type === MeiTableColumn));
</script>

<template>
  <thead>
    <tr>
      <component :is="node" v-for="(node, index) in columns" :key="node.key ?? node.props?.id ?? index" />
    </tr>
  </thead>
</template>
