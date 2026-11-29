<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's dashboard
 * templates' shell.
 *
 * The frame the dashboard screens share: the floating navigation panel on the
 * left (a drawer below `lg`), and the screen itself — its heading with the
 * bell, the filter and the primary action, then the content.
 *
 *   <MeiAppShell :crumbs="[{ label: 'Acme' }, { label: 'Finance' }]" title="Finance" action-label="Add transaction" selected="finance" @action="add">
 *     <MeiStatCards :stats="stats" />
 *     …
 *   </MeiAppShell>
 *
 * The navigation rows come from the caller, so each host decides where
 * "Home" or "Finance" leads; the shell marks the one `selected`.
 */
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { PageHeaderCrumb } from './mei-page-header.vue';

export interface AppShellProps {
  /** The navigation row shown as the current one. */
  selected?: string;
  navItems?: DashboardNavItem[];
  crumbs?: PageHeaderCrumb[];
  title: string;
  actionLabel?: string;
  filterLabel?: string;
  notifications?: number;
  filterDisabled?: boolean;
  /** Whether the screen has the heading row (the crumbs, the bell, the actions). Default on; off, the content starts at the top and the phone's menu button floats over it. */
  header?: boolean;
  /** Fill the height of the container and scroll inside, instead of growing with the page. */
  contained?: boolean;
  /** Artwork of the settings modal's plan card; omit it for the built-in shader art. */
  planArtSrc?: string;
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { ref } from 'vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiDrawer from '@/base/drawer/mei-drawer.vue';
import MeiDashboardSidebar from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import { RiMenuLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import MeiPageHeader from './mei-page-header.vue';

defineOptions({ name: 'MeiAppShell' });

const props = withDefaults(defineProps<AppShellProps>(), {
  selected: 'home',
  navItems: () => [],
  crumbs: () => [],
  actionLabel: undefined,
  filterLabel: undefined,
  notifications: undefined,
  filterDisabled: false,
  header: true,
  contained: false,
  planArtSrc: undefined,
  ariaLabel: undefined,
});
const emit = defineEmits<{
  action: [];
  filter: [];
  notifications: [];
  /** A crumb with an `href` was pressed. */
  navigate: [crumb: PageHeaderCrumb];
}>();

/* Below `lg` the navigation lives in a drawer the menu button opens */
const navOpen = ref(false);
</script>

<template>
  <div :class="cx('flex w-full min-w-0 flex-col bg-background-primary-default lg:flex-row lg:gap-4 lg:p-4', props.contained ? 'h-full min-h-0' : 'min-h-[760px]')">
    <!-- The floating panel, in a rail of its own so the screen scrolls past it -->
    <div class="hidden w-[292px] shrink-0 lg:block">
      <div class="sticky top-4 h-[calc(100dvh-2rem)] max-h-[960px] min-h-[640px]">
        <slot name="sidebar">
          <MeiDashboardSidebar :items="props.navItems" :selected="props.selected" :plan-art-src="props.planArtSrc" />
        </slot>
      </div>
    </div>

    <div class="flex min-w-0 flex-1 flex-col gap-5 lg:py-1.5">
      <div v-if="props.header" class="px-4 pt-4 lg:px-0 lg:pt-0">
        <MeiPageHeader
          :crumbs="props.crumbs"
          :title="props.title"
          :action-label="props.actionLabel"
          :filter-label="props.filterLabel"
          :notifications="props.notifications"
          :filter-disabled="props.filterDisabled"
          :aria-label="props.ariaLabel"
          @action="emit('action')"
          @filter="emit('filter')"
          @notifications="emit('notifications')"
          @navigate="emit('navigate', $event)"
        >
          <template #leading>
            <MeiIconButton class="lg:hidden" :icon="RiMenuLine" aria-label="打开导航" @click="navOpen = true" />
          </template>
          <template v-if="$slots.tools" #tools><slot name="tools" /></template>
          <template #actions><slot name="actions" /></template>
        </MeiPageHeader>
      </div>

      <main class="relative flex min-w-0 flex-1 flex-col gap-4 px-4 pb-4 lg:px-0 lg:pb-0" :class="[props.contained ? 'min-h-0 overflow-y-auto' : undefined, props.header ? undefined : 'pt-4']">
        <!-- With no heading row, the phone's menu button floats over the screen -->
        <MeiIconButton v-if="!props.header" class="absolute top-3 left-3 z-10 lg:hidden" :icon="RiMenuLine" aria-label="打开导航" @click="navOpen = true" />
        <slot />
      </main>
    </div>

    <MeiDrawer v-model:open="navOpen" placement="start" size="sm" aria-label="导航" class-name="p-2">
      <div class="h-full">
        <MeiDashboardSidebar mobile :items="props.navItems" :selected="props.selected" :plan-art-src="props.planArtSrc" @close="navOpen = false" />
      </div>
    </MeiDrawer>
  </div>
</template>
