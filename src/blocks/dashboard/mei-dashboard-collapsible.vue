<script lang="ts">
/**
 * Ported from BoardUI 'components/application/dashboard/dashboard-sidebar.tsx' (`Collapsible`, MIT) —
 * the same label slot lives in the user and team menus.
 * Collapsible text/badge slot: blurs + fades + shrinks away when the rail
 * closes, and blurs back in on expand. The icons/rows themselves stay pinned in
 * place — only these label/badge slots animate — so nothing jumps to center.
 */
export interface DashboardCollapsibleProps {
  collapsed: boolean;
  /**
   * The expanded slot's width cap. A nav row's is the row itself (`max-w-full`,
   * the default: a fixed cap clipped any label wider than it); the menu
   * triggers use `max-w-40`.
   */
  expandedClass?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiDashboardCollapsible' });

const props = withDefaults(defineProps<DashboardCollapsibleProps>(), { expandedClass: 'max-w-full' });

const classes = computed(() =>
  cx(
    'flex min-w-0 items-center overflow-hidden transition-[max-width,opacity,filter] duration-300 ease-in-out',
    props.collapsed ? 'max-w-0 opacity-0 blur-[3px]' : cx(props.expandedClass, 'opacity-100 blur-0'),
  ),
);
</script>

<template>
  <span :class="classes"><slot /></span>
</template>
