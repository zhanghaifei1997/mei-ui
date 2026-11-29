<script lang="ts">
/**
 * Ported from BoardUI `components/base/table/table.tsx` (`TableCell`, MIT).
 * One cell of a MeiTableRow. `isRowHeader` marks the cell that names the row.
 */
export interface TableCellProps {
  isRowHeader?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiTableCell', inheritAttrs: false });

withDefaults(defineProps<TableCellProps>(), { isRowHeader: false });
const attrs = useAttrs();

const classes = computed(() => cx(attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <td v-bind="restAttrs" :class="classes"><slot /></td>
</template>
