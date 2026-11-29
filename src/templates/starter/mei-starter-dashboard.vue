<script lang="ts">
/**
 * Ported from BoardUI `app/dashboard/page.tsx` (MIT).
 *
 * The starter's dashboard page inside the starter shell: stat cards, the two free
 * chart cards side by side, then the customers table.
 *
 *   <MeiStarterDashboardPage @create="newTicket" @filter="openFilters" />
 */
import type { IconComponent } from '@/icons';
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';

export interface StarterDashboardPageProps {
  /** The page's name, shown as the current breadcrumb item. Default "仪表盘". */
  title?: string;
  /** The heading over the content. Default "欢迎回来，张海". */
  heading?: string;
  /** Icon on the current breadcrumb item. Default a house. */
  icon?: IconComponent;
  /** "" in a deployed copy, the site prefix on boardui.com; every nav link is built on it. */
  base?: string;
  /** The sidebar's rows. Default `starterNav(base)`. */
  navItems?: DashboardNavItem[];
  /** Fit a fixed-height host instead of the viewport; see MeiStarterAppShell. */
  contained?: boolean;
}
</script>

<script setup lang="ts">
import { RiHomeLine } from '@/icons/generated/index';
import MeiDataTableExample from '@/blocks/data-table/mei-data-table-example.vue';
import MeiStatCards from '@/blocks/dashboard/mei-stat-cards.vue';
import MeiOrdersChartCard from '@/charts/dashboard/mei-orders-chart-card.vue';
import MeiRevenueChartCard from '@/charts/dashboard/mei-revenue-chart-card.vue';
import MeiStarterAppShell from './mei-starter-app-shell.vue';

defineOptions({ name: 'MeiStarterDashboardPage' });

const props = withDefaults(defineProps<StarterDashboardPageProps>(), {
  title: '仪表盘',
  heading: '欢迎回来，张海',
  icon: undefined,
  base: '',
  navItems: undefined,
  contained: false,
});
// The shell's default header buttons
const emit = defineEmits<{
  create: [];
  filter: [];
  notificationAction: [notificationId: string, actionId: string];
}>();
</script>

<template>
  <MeiStarterAppShell
    selected="dashboard"
    :title="props.title"
    :heading="props.heading"
    :icon="props.icon ?? RiHomeLine"
    :base="props.base"
    :nav-items="props.navItems"
    :contained="props.contained"
    @create="emit('create')"
    @filter="emit('filter')"
    @notification-action="(id, action) => emit('notificationAction', id, action)"
  >
    <MeiStatCards variant="footer" />

    <div class="flex w-full flex-col items-stretch gap-4 xl:flex-row">
      <MeiRevenueChartCard />
      <MeiOrdersChartCard />
    </div>

    <MeiDataTableExample />
  </MeiStarterAppShell>
</template>
