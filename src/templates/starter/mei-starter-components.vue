<script lang="ts">
/**
 * Ported from BoardUI `app/components/page.tsx` (MIT): the starter's catalogue page, with the
 * tier filter in the header. Upstream's cards link out to boardui.com; here each card leads
 * wherever `hrefFor` sends it.
 *
 *   <MeiStarterComponentsPage :href-for="(entry) => `#/${entry.href.slice('/components/'.length)}`" />
 */
import type { CatalogEntry, CatalogFilter } from './starter-catalog';
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { IconComponent } from '@/icons';

export interface StarterComponentsPageProps {
  title?: string;
  /** Icon on the current breadcrumb item. Default a grid. */
  icon?: IconComponent;
  /** "" in a deployed copy, the site prefix on boardui.com. */
  base?: string;
  /** The sidebar's rows. Default `starterNav(base)`. */
  navItems?: DashboardNavItem[];
  /** Fit a fixed-height host instead of the viewport; see MeiStarterAppShell. */
  contained?: boolean;
  /** Controlled tier filter (`v-model`). */
  modelValue?: CatalogFilter;
  defaultValue?: CatalogFilter;
  /** Where a card leads. Default the entry's own `/components/<slug>` path. */
  hrefFor?: (entry: CatalogEntry) => string;
  /** Open cards in a new tab, as the starter does when linking out to the docs. */
  external?: boolean;
}
</script>

<script setup lang="ts">
import { RiLayoutGridLine } from '@/icons/generated/index';
import { useControllable } from '@/aria/controllable';
import MeiCatalogTierFilter from './mei-catalog-tier-filter.vue';
import MeiStarterAppShell from './mei-starter-app-shell.vue';
import MeiStarterCatalog from './mei-starter-catalog.vue';

defineOptions({ name: 'MeiStarterComponentsPage' });

const props = withDefaults(defineProps<StarterComponentsPageProps>(), {
  title: '组件与区块',
  icon: undefined,
  base: '',
  navItems: undefined,
  contained: false,
  modelValue: undefined,
  defaultValue: undefined,
  hrefFor: undefined,
  external: false,
});
const emit = defineEmits<{
  'update:modelValue': [filter: CatalogFilter];
  change: [filter: CatalogFilter];
  create: [];
  filter: [];
  notificationAction: [notificationId: string, actionId: string];
}>();

// One filter for the header's pills and the list, owned here whether or not the host controls it
const tier = useControllable<CatalogFilter>(
  () => props.modelValue,
  () => props.defaultValue ?? 'all',
  (value) => {
    emit('update:modelValue', value);
    emit('change', value);
  },
);
</script>

<template>
  <MeiStarterAppShell
    selected="components"
    :title="props.title"
    :icon="props.icon ?? RiLayoutGridLine"
    :base="props.base"
    :nav-items="props.navItems"
    :contained="props.contained"
    column-class-name="max-w-[964px]"
    @create="emit('create')"
    @filter="emit('filter')"
    @notification-action="(id, action) => emit('notificationAction', id, action)"
  >
    <template #actions>
      <MeiCatalogTierFilter :model-value="tier" @update:model-value="(value) => (tier = value)" />
    </template>

    <MeiStarterCatalog :model-value="tier" :href-for="props.hrefFor" :external="props.external" />
  </MeiStarterAppShell>
</template>
