<script lang="ts">
/** Ported from BoardUI `components/base/table/table.tsx` (`TableBody`, MIT). The body of a MeiTable: its MeiTableRows. */
export interface TableBodyProps {}
</script>

<script setup lang="ts">
defineOptions({ name: 'MeiTableBody' });
defineProps<TableBodyProps>();
</script>

<template>
  <tbody><slot /></tbody>
</template>
