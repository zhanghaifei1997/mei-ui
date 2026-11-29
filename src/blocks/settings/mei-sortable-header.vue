<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-storage.tsx' (`SortableHeader`, MIT).
 * A column header that sorts its column: off → ascending → descending → off.
 */
export type SortKey = 'name' | 'uploadedOn' | 'bytes';
export type SortState = { key: SortKey; dir: 'asc' | 'desc' } | null;

export interface SortableHeaderProps {
  label: string;
  sortKey: SortKey;
  sort: SortState;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { ChevronSortDown } from '@/foundations/icons/chevrons';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiSortableHeader' });

const props = defineProps<SortableHeaderProps>();
const emit = defineEmits<{ sort: [key: SortKey] }>();

const active = computed(() => props.sort?.key === props.sortKey);
</script>

<template>
  <button
    type="button"
    :aria-label="`按${label}排序`"
    class="flex cursor-pointer items-center gap-0.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus-ring"
    @click="emit('sort', sortKey)"
  >
    <span :class="cx('text-body-medium whitespace-nowrap', active ? 'text-text-primary' : 'text-text-tertiary')">{{ label }}</span>
    <span class="flex size-6 shrink-0 items-center justify-center">
      <ChevronSortDown
        :class="cx('size-6 transition-[transform,color] duration-150 ease', active ? 'text-text-secondary' : 'text-text-tertiary', active && sort?.dir === 'asc' && 'rotate-180')"
      />
    </span>
  </button>
</template>
