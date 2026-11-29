<script lang="ts">
/**
 * Ported from BoardUI `components/base/dropdown/dropdown.tsx` (`DropdownDivider`, MIT).
 * Full-bleed 1px divider between groups (bleeds through the panel's p-2.5).
 * my-1.5 + the dialog's gap-1 on both sides = the original 10px breathing room.
 */
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { useDropdownVariant } from './dropdown-context';
import { MENU_DIVIDER_COMPACT } from './menu-styles';

defineOptions({ name: 'MeiDropdownDivider' });

const attrs = useAttrs();
const compact = useDropdownVariant() === 'compact';

const classes = computed(() =>
  cx('-mx-2.5 my-1.5 h-px shrink-0 bg-border-button-default', compact && MENU_DIVIDER_COMPACT, attrs.class as string | undefined),
);
</script>

<template>
  <div :class="classes" />
</template>
