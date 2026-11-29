<script lang="ts">
/**
 * Ported from BoardUI `components/application/app-shell/app-shell.tsx` (`AppShell`, MIT).
 * The `ProOfferCard` upstream renders at the end is left out on purpose: it is
 * the site's own promotion, not part of the page frame.
 *
 * The starter's page frame: the sidebar, a drawer for phones, and a titled
 * content card. Every page of the starter except the chat renders inside it,
 * and the chat shares its navigation, so the sidebar only ever links to pages
 * the app actually has.
 *
 *   <MeiStarterAppShell selected="dashboard" title="仪表盘" heading="欢迎回来，张海" :icon="RiHomeLine">
 *     <MeiStatCards variant="footer" />
 *   </MeiStarterAppShell>
 *
 * Upstream read the starter's base path and the current page off the URL;
 * MeiUI leaves routing to the host, so both are props. `starterSelected(path)`
 * gives the key for a path when the host has one.
 */
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { IconComponent } from '@/icons';

export interface StarterAppShellProps {
  /** The page's name, shown as the current breadcrumb item. */
  title: string;
  /** The heading over the content. Defaults to the title. */
  heading?: string;
  /** Icon on the current breadcrumb item. Default the dashboard glyph. */
  icon?: IconComponent;
  /** The nav key shown as selected: a key of `starterNav`, or a path for `starterSelected`. Default "chat". */
  selected?: string;
  /** "" in a deployed copy, the site prefix on boardui.com; every nav link is built on it. */
  base?: string;
  /** The sidebar's rows. Default `starterNav(base)`; bring your own to point them somewhere else. */
  navItems?: DashboardNavItem[];
  /**
   * Fit a fixed-height host (a preview pane) instead of the viewport:
   * `--mei-template-preview-height` tall, 760px unless the host sets it higher up.
   */
  contained?: boolean;
  /** Overrides the 1300px content column, e.g. `max-w-[964px]` for the catalogue's grids. */
  columnClassName?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiBreadcrumb from '@/base/breadcrumb/mei-breadcrumb.vue';
import MeiBreadcrumbItem from '@/base/breadcrumb/mei-breadcrumb-item.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiDashboardSidebar from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import { RiAddFill, RiCloseLine, RiDashboardLine, RiFilter3Fill, RiMenuLine } from '@/icons/generated/index';
import { starterNav } from '@/templates/chat-starter/mei-agent-chat.vue';
import { cx } from '@/utils/cx';
import MeiNotificationBell from './mei-notification-bell.vue';

defineOptions({ name: 'MeiStarterAppShell', inheritAttrs: false });

const props = withDefaults(defineProps<StarterAppShellProps>(), {
  heading: undefined,
  icon: undefined,
  selected: 'chat',
  base: '',
  navItems: undefined,
  contained: false,
  columnClassName: undefined,
});
// The default header buttons: the bell's notification actions, 筛选 and 新建工单
const emit = defineEmits<{
  notificationAction: [notificationId: string, actionId: string];
  filter: [];
  create: [];
}>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const navOpen = ref(false);
const items = computed<DashboardNavItem[]>(() => props.navItems ?? starterNav(props.base));
</script>

<template>
  <div
    v-bind="restAttrs"
    :class="
      cx(
        'relative flex w-full gap-4 overflow-hidden bg-background-full p-3',
        props.contained ? 'h-[var(--mei-template-preview-height)] min-h-[560px]' : 'h-dvh',
        attrs.class as string | undefined,
      )
    "
  >
    <MeiDashboardSidebar :items="items" :selected="props.selected" class="hidden lg:flex" />

    <!-- Below lg the sidebar rides in as an overlay drawer. -->
    <div v-if="navOpen" class="fixed inset-0 z-50 flex lg:hidden">
      <button type="button" aria-label="关闭导航" class="absolute inset-0 cursor-pointer bg-black/40" @click="navOpen = false" />
      <div class="relative flex h-full p-3">
        <MeiDashboardSidebar mobile :items="items" :selected="props.selected" class="flex" @close="navOpen = false" />
      </div>
    </div>

    <main class="relative flex min-h-0 min-w-0 flex-1 justify-center overflow-x-hidden overflow-y-auto bg-background-full sm:pt-3">
      <div :class="cx('flex w-full max-w-[1300px] flex-col gap-2.5', props.columnClassName)">
        <header class="flex w-full flex-col gap-2">
          <MeiBreadcrumb>
            <MeiBreadcrumbItem href="#">
              <MeiAvatar size="xs" color="blue" initials="星" />
              星图科技
            </MeiBreadcrumbItem>
            <MeiBreadcrumbItem href="#">
              <MeiAvatar size="xs" color="neutral" initials="张" />
              张海
            </MeiBreadcrumbItem>
            <MeiBreadcrumbItem current :icon="props.icon ?? RiDashboardLine">
              {{ props.title }}
            </MeiBreadcrumbItem>
          </MeiBreadcrumb>
          <div class="flex w-full flex-wrap items-end justify-between gap-2">
            <div class="flex min-w-0 items-center gap-1.5">
              <MeiIconButton
                :icon="navOpen ? RiCloseLine : RiMenuLine"
                size="medium"
                aria-label="打开导航"
                class="lg:hidden"
                @click="navOpen = !navOpen"
              />
              <h1 class="px-1 text-title-2-medium whitespace-nowrap text-text-primary">{{ props.heading ?? props.title }}</h1>
            </div>
            <div class="flex flex-wrap items-center justify-end gap-2.5">
              <!-- The default set: the bell, 筛选, 新建工单. An empty `actions` slot gives none. -->
              <slot name="actions">
                <MeiNotificationBell @action="(id, action) => emit('notificationAction', id, action)" />
                <MeiButton variant="secondary" size="medium" :leading-icon="RiFilter3Fill" @click="emit('filter')">筛选</MeiButton>
                <MeiButton variant="primary" size="medium" :leading-icon="RiAddFill" @click="emit('create')">新建工单</MeiButton>
              </slot>
            </div>
          </div>
        </header>
        <div class="flex w-full flex-col gap-4 pb-4"><slot /></div>
      </div>
    </main>
  </div>
</template>
