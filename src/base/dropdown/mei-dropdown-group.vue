<script lang="ts">
/**
 * Ported from BoardUI `components/base/dropdown/dropdown.tsx` (`DropdownGroup`, `DropdownDivider`, MIT).
 * A group of rows with an optional muted heading, and the full-bleed divider
 * between groups.
 *
 *   <MeiDropdownGroup label="Add">…rows…</MeiDropdownGroup>
 *   <MeiDropdownDivider />
 */
export interface DropdownGroupProps {
  /** Muted body-medium heading above the rows. */
  label?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { useDropdownVariant } from './dropdown-context';
import { MENU_DIVIDER_COMPACT } from './menu-styles';

defineOptions({ name: 'MeiDropdownGroup' });

const props = defineProps<DropdownGroupProps>();
const attrs = useAttrs();
const compact = useDropdownVariant() === 'compact';

// pt-1 is spacing for the group LABEL — a label-less group must not carry it,
// or its first row floats 4px lower than the panel padding implies.
const classes = computed(() =>
  cx('flex w-full flex-col', compact ? 'gap-1' : 'gap-1.5', props.label && 'pt-1', attrs.class as string | undefined),
);
</script>

<template>
  <div :class="classes">
    <span v-if="props.label" class="ps-2 text-body-medium text-text-secondary">{{ props.label }}</span>
    <div class="flex w-full flex-col gap-1"><slot /></div>
  </div>
</template>
