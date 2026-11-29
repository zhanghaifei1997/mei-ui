<script lang="ts">
/**
 * Ported from BoardUI 'components/application/dashboard/dashboard-sidebar.tsx' (`NavItem`, MIT).
 * One navigation row: icon, a label that folds away when the rail collapses,
 * and an optional badge in the `badge` slot.
 *
 *   <MeiDashboardNavItem :icon="RiHomeLine" label="首页" href="/" :is-selected="true">
 *     <template #badge><MeiCounter color="primary">152</MeiCounter></template>
 *   </MeiDashboardNavItem>
 *
 * Action rows (e.g. Settings → modal) pass `@select`: it intercepts the
 * navigation instead of following `href`.
 */
import type { IconComponent } from '@/icons';

export interface DashboardNavItemProps {
  icon: IconComponent;
  label: string;
  isSelected?: boolean;
  collapsed?: boolean;
  href?: string;
  /** Action rows intercept the navigation. */
  onSelect?: (event: MouseEvent) => void;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { cx } from '@/utils/cx';
import MeiDashboardCollapsible from './mei-dashboard-collapsible.vue';

defineOptions({ name: 'MeiDashboardNavItem' });

const props = withDefaults(defineProps<DashboardNavItemProps>(), { isSelected: false, collapsed: false, href: '#', onSelect: undefined });
const slots = defineSlots<{ badge?: () => unknown; default?: () => unknown }>();

const hasBadge = computed(() => Boolean(slots.badge));

const onClick = (event: MouseEvent) => {
  if (!props.onSelect) return;
  event.preventDefault();
  props.onSelect(event);
};

const classes = computed(() =>
  cx(
    'flex items-center justify-between overflow-hidden rounded-2lg p-2',
    'transition-[width,background-color] duration-300 ease-in-out',
    props.collapsed ? 'w-9' : 'w-full',
    props.isSelected ? 'bg-linear-to-b from-accent-500 to-accent-600 shadow-nav-selected' : 'hover:bg-background-secondary-hover',
  ),
);
</script>

<template>
  <a
    :href="props.href"
    :aria-current="props.isSelected ? 'page' : undefined"
    :aria-label="props.label"
    :title="props.collapsed ? props.label : undefined"
    :class="classes"
    @click="onClick"
  >
    <span class="flex min-w-0 items-center gap-2">
      <component :is="props.icon" :class="cx('size-5 shrink-0', props.isSelected ? 'text-white' : 'text-foreground-icon-secondary')" aria-hidden="true" />
      <MeiDashboardCollapsible :collapsed="props.collapsed">
        <span :class="cx('text-body-medium whitespace-nowrap', props.isSelected ? 'text-white' : 'text-text-secondary')">{{ props.label }}</span>
      </MeiDashboardCollapsible>
    </span>
    <MeiDashboardCollapsible v-if="hasBadge" :collapsed="props.collapsed"><slot name="badge" /></MeiDashboardCollapsible>
  </a>
</template>
