<script lang="ts">
/**
 * Ported from BoardUI 'components/application/dashboard/dashboard-sidebar.tsx' (MIT).
 * Figma sources:
 *   expanded  → Board UI → dashboard 1 → Sidebar (node 3731:2934)
 *   collapsed → Board UI → Sidebar (node 3768:3382)
 *
 * Floating sidebar panel. Expanded: 260px wide, p 12, radius/3xl (24px),
 * white 1px border, "Background/Sidebar Elevation" shadow, bg
 * background/secondary. Collapsed: 60px wide (36px icon items + 12px
 * padding); collapse button sits centered above the workspace avatar, quick
 * search becomes a 36px neutral-200 square, nav items become icon-only
 * squares, the team card reduces to its avatar.
 *
 * The two states morph into each other: the panel width animates while
 * labels / badges / kbd collapse via max-width + opacity.
 *
 *   <MeiDashboardSidebar selected="home" />
 *   <MeiDashboardSidebar selected="home" plan-art-src="/brand/plan.png" />
 *
 * Quick search opens with the button or ⌘L / Ctrl+L; the "设置" row opens
 * the settings modal.
 */
import type { IconComponent } from '@/icons';
import {
  RiAsterisk,
  RiBankLine,
  RiCalendarLine,
  RiChatAiLine,
  RiCloseLine,
  RiCustomerServiceLine,
  RiHomeLine,
  RiImageAiLine,
  RiKanbanView2,
  RiMegaphoneLine,
  RiSearchLine,
  RiSettings4Line,
  RiSideBarFill,
  RiUserSmileLine,
} from '@/icons/generated/index';

/** A primary navigation row. Rows without an `href` are decoration only. */
export interface DashboardNavItem {
  key: string;
  label: string;
  icon: IconComponent;
  href?: string;
  badge?: string | number;
}

/** Kept as a name for callers that typed their `selected` prop; any key works. */
export type DashboardNavKey = string;

/** The Pro dashboard's navigation, the default set. */
export const DASHBOARD_NAV: DashboardNavItem[] = [
  { key: 'home', label: '首页', icon: RiHomeLine, href: '/templates/dashboard', badge: 152 },
  { key: 'project-board', label: '项目看板', icon: RiKanbanView2, href: '/templates/project-board' },
  { key: 'marketing', label: '营销', icon: RiMegaphoneLine, href: '/templates/marketing' },
  { key: 'calendar', label: '日历', icon: RiCalendarLine, href: '/templates/calendar' },
  { key: 'finance', label: '财务', icon: RiBankLine, href: '/templates/finance' },
  { key: 'medical', label: '医疗报告', icon: RiAsterisk, href: '/templates/medical-profile' },
  { key: 'ai-chat', label: 'AI 对话', icon: RiChatAiLine, href: '/templates/ai-chat' },
  { key: 'ai-image', label: 'AI 图像生成', icon: RiImageAiLine, href: '/templates/ai-image-generation' },
  { key: 'profile', label: '个人资料', icon: RiUserSmileLine, href: '/templates/ai-profile' },
];

export interface DashboardSidebarProps {
  /** Rendered inside the mobile drawer: always expanded, close button instead of collapse. */
  mobile?: boolean;
  /** Expanded width fills its container below `lg` instead of the fixed
   *  260px (e.g. the landing page, where the sidebar isn't in a drawer).
   *  Collapsed width stays the fixed 60px rail at every breakpoint — the
   *  whole point of collapsing is to shrink, so it must never get
   *  overridden back to full width. */
  fluid?: boolean;
  /** Hide the app-level theme control when the sidebar is used as marketing artwork. */
  showThemeToggle?: boolean;
  /** `false` hides the quick search: its button, its field and the ⌘L shortcut. Default true. */
  showSearch?: boolean;
  /** `false` hides the "帮助与支持" row. Default true; the row emits `support`. */
  showSupport?: boolean;
  /**
   * `false` hides the "设置" row. Default true: the row emits `settings`, and opens MeiUI's own
   * settings modal unless the host handles that event.
   */
  showSettings?: boolean;
  /** `false` hides the team card and its menu. Default true. */
  showTeam?: boolean;
  /** `false` hides the account menu. Default true; its rows emit `account`. */
  showUserMenu?: boolean;
  /** Which nav item shows the selected (filled blue) state. */
  selected?: DashboardNavKey;
  /** Primary navigation rows. The Pro dashboard's set unless a screen brings its own. */
  items?: DashboardNavItem[];
  /** Removes the floating panel treatment for a sidebar revealed beneath mobile content. */
  flat?: boolean;
  /** Artwork of the settings modal's Current plan card; omit it for the built-in shader art. */
  planArtSrc?: string;
  /** Start as the 60px icon rail (desktop only; the mobile drawer is always expanded). */
  defaultCollapsed?: boolean;
}
</script>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onMounted, onUnmounted, ref, shallowRef, useAttrs, watch } from 'vue';
import MeiCounter from '@/base/badges/mei-counter.vue';
import MeiCloseButton from '@/base/buttons/mei-close-button.vue';
import MeiKbd from '@/base/badges/mei-kbd.vue';
import MeiThemeToggle from '@/blocks/theme/mei-theme-toggle.vue';
import MeiSettingsModal from '@/blocks/settings/mei-settings-modal.vue';
import { cx } from '@/utils/cx';
import MeiDashboardCollapsible from './mei-dashboard-collapsible.vue';
import MeiDashboardNavItem from './mei-dashboard-nav-item.vue';
import MeiDashboardTeamMenu from './mei-dashboard-team-menu.vue';
import MeiDashboardUserMenu from './mei-dashboard-user-menu.vue';

defineOptions({ name: 'MeiDashboardSidebar' });

const props = withDefaults(defineProps<DashboardSidebarProps>(), {
  mobile: false,
  fluid: false,
  showThemeToggle: true,
  showSearch: true,
  showSupport: true,
  showSettings: true,
  showTeam: true,
  showUserMenu: true,
  selected: 'home',
  items: () => DASHBOARD_NAV,
  flat: false,
  planArtSrc: undefined,
  defaultCollapsed: false,
});
const emit = defineEmits<{ close: []; support: []; settings: []; /** A row of the account menu was pressed. */ account: [] }>();
// The listeners a host passed, declared emits included: `attrs` does not carry those
const instance = getCurrentInstance();
const listens = (event: string) => typeof instance?.vnode.props?.[`on${event}`] === 'function';

const collapsedState = ref(props.defaultCollapsed);
const settingsOpen = ref(false);
// A host that handles `settings` brings its own settings screen; without a listener MeiUI's modal opens
const openSettings = () => {
  emit('settings');
  if (!listens('Settings')) settingsOpen.value = true;
};
const suppressUserHover = ref(false);
const searchActive = ref(false);
const query = ref('');
const searchTrigger = shallowRef<HTMLButtonElement | null>(null);
const searchField = shallowRef<HTMLElement | null>(null);
const searchInput = shallowRef<HTMLInputElement | null>(null);
const collapsed = computed(() => (props.mobile ? false : collapsedState.value));
const normalizedQuery = computed(() => query.value.trim().toLowerCase());
const matches = (label: string) => label.toLowerCase().includes(normalizedQuery.value);
const SECONDARY_LABELS = ['帮助与支持', '设置'];
const secondaryMatch = computed(() => SECONDARY_LABELS.some(matches));

const activateSearch = () => {
  if (!props.showSearch) return;
  if (!props.mobile) collapsedState.value = false;
  searchActive.value = true;
};

const deactivateSearch = (restoreFocus: boolean) => {
  query.value = '';
  searchActive.value = false;
  if (restoreFocus) window.requestAnimationFrame(() => searchTrigger.value?.focus());
};

// Focus the field once it is on screen
let focusFrame = 0;
watch(searchActive, async (active) => {
  if (!active) {
    window.cancelAnimationFrame(focusFrame);
    return;
  }
  await nextTick();
  focusFrame = window.requestAnimationFrame(() => searchInput.value?.focus());
});

// A press anywhere else closes the search
const onOutsideClick = (event: MouseEvent) => {
  const target = event.target;
  if (target instanceof Node && searchField.value?.contains(target)) return;
  deactivateSearch(false);
};
watch(searchActive, (active) => {
  if (active) document.addEventListener('click', onOutsideClick);
  else document.removeEventListener('click', onOutsideClick);
});

// ⌘L / Ctrl+L opens quick search
const onShortcut = (event: KeyboardEvent) => {
  if (event.key.toLowerCase() === 'l' && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    activateSearch();
  }
};
onMounted(() => window.addEventListener('keydown', onShortcut));
onUnmounted(() => {
  window.removeEventListener('keydown', onShortcut);
  window.cancelAnimationFrame(focusFrame);
  document.removeEventListener('click', onOutsideClick);
});

// `class` lands on the panel itself (upstream's `className` on the `<aside>`)
const attrs = useAttrs();
const asideClasses = computed(() =>
  cx(
    'flex h-full shrink-0 flex-col justify-between overflow-hidden',
    props.flat ? 'bg-background-full' : 'rounded-3xl border border-border-button-white bg-background-secondary-default shadow-sidebar',
    'transition-[width] duration-300 ease-in-out',
    // Collapsed rail keeps the 60px spec: 1px border + 11px padding on each
    // side leaves an exactly 36px column so the w-9 (36px) icon items center.
    collapsed.value ? 'w-[60px] px-[11px] py-3' : props.fluid ? 'w-full p-3 lg:w-[260px]' : 'w-[260px] p-3',
    attrs.class as string | undefined,
  ),
);

const switcherClasses = computed(() =>
  cx('flex w-full transition-[gap] duration-300 ease-in-out', collapsed.value ? 'flex-col-reverse items-start justify-center gap-2.5' : 'flex-row items-center justify-between'),
);

const userMenuClipClasses = computed(() =>
  cx(
    '-m-2 min-w-0 overflow-hidden p-2 transition-[max-width,opacity,transform] duration-300 ease-in-out',
    props.mobile && props.flat && searchActive.value ? 'max-w-0 scale-95 opacity-0' : 'max-w-[206px] scale-100 opacity-100',
  ),
);

const inlineSearchClasses = computed(() =>
  cx(
    'flex h-9 items-center overflow-hidden rounded-full bg-background-tertiary-default transition-[width,box-shadow] duration-300 ease-in-out',
    searchActive.value ? 'w-full gap-2 pe-2.5 ps-2 ring-2 ring-inset ring-border-button-active' : 'w-9 gap-0 px-2',
  ),
);

const inlineSearchInputClasses = computed(() =>
  cx(
    'min-w-0 bg-transparent text-body-medium tracking-[-0.015em] text-text-primary outline-none placeholder:text-text-tertiary',
    'transition-[width,opacity] duration-200 ease-in-out',
    searchActive.value ? 'w-full flex-1 opacity-100 delay-100' : 'pointer-events-none w-0 flex-none opacity-0 delay-0',
  ),
);

const inlineSearchCloseClasses = computed(() =>
  cx('shrink-0 bg-background-tertiary-hover transition-opacity duration-150', searchActive.value ? 'opacity-100 delay-150' : 'pointer-events-none opacity-0 delay-0'),
);

const quickSearchClasses = computed(() =>
  cx(
    'flex cursor-pointer items-center gap-2 p-2 hover:bg-background-tertiary-hover/55',
    'transition-[width,border-radius,background-color] duration-300 ease-in-out',
    collapsed.value ? 'w-9 rounded-full bg-background-tertiary-default' : 'w-full rounded-full bg-background-tertiary-default',
  ),
);

const navClasses = computed(() => cx('flex w-full flex-col gap-1', !collapsed.value && 'px-0.5'));

const shownItems = computed(() => props.items.filter((item) => item.label.toLowerCase().includes(normalizedQuery.value)));
const showNoResults = computed(() => shownItems.value.length === 0 && !secondaryMatch.value && !collapsed.value);

const collapseButtonClasses = computed(() =>
  cx('cursor-pointer text-foreground-icon-secondary transition-transform duration-300 ease-in-out', collapsed.value && 'flex w-9 items-center justify-center'),
);
</script>

<template>
  <aside :class="asideClasses">
    <!-- `overflow-y: auto` forces the x axis to clip too, and this box hugs
         its contents on every side — so the selected item's 1px ring, the
         profile's hover pill (which outsets 6px) and focus rings all landed
         outside it. Padding moves the clip edge out; the matching negative
         margin borrows that space back from the rail's own padding, leaving
         every child exactly where it was. -->
    <div class="-m-2 flex min-h-0 w-[calc(100%+16px)] flex-col gap-3 overflow-y-auto p-2 [scrollbar-width:none]">
      <!-- Workspace switcher / collapse control -->
      <div :class="switcherClasses">
        <!-- The clip is here to hide the label as `max-width` animates shut,
             but it also cropped the trigger's hover pill down to four corner
             arcs. Same trick as the scroller: pad the clip box out by the
             pill's 8px reach and pull it back with a negative margin, so the
             widths below are 16px larger than the footprint they produce. -->
        <div v-if="props.showUserMenu" :class="userMenuClipClasses">
          <MeiDashboardUserMenu
            :collapsed="collapsed"
            :suppress-hover="suppressUserHover"
            :avatar-class-name="flat ? 'bg-background-tertiary-default dark:bg-background-secondary-default' : undefined"
            @hover-suppression-end="suppressUserHover = false"
            @select="emit('account')"
          />
        </div>

        <!-- flat mobile: the search lives in the header row -->
        <div v-if="mobile && flat && props.showSearch" ref="searchField" :class="inlineSearchClasses">
          <button ref="searchTrigger" type="button" aria-label="搜索" class="flex size-5 shrink-0 cursor-pointer items-center justify-center text-foreground-icon-secondary" @click="activateSearch">
            <RiSearchLine class="size-5" aria-hidden="true" />
          </button>
          <input
            ref="searchInput"
            type="search"
            aria-label="筛选导航项"
            :value="query"
            placeholder="搜索…"
            :tabindex="searchActive ? 0 : -1"
            :class="inlineSearchInputClasses"
            @input="query = ($event.target as HTMLInputElement).value"
            @keydown="
              (event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  deactivateSearch(true);
                }
              }
            "
          />
          <MeiCloseButton size="2xs" aria-label="清空搜索" :class="inlineSearchCloseClasses" @click="deactivateSearch(true)" />
        </div>

        <!-- drawer: a close button -->
        <button v-else-if="mobile" type="button" aria-label="关闭侧边栏" class="cursor-pointer text-foreground-icon-secondary" @click="emit('close')">
          <RiCloseLine class="size-5" aria-hidden="true" />
        </button>

        <!-- desktop: collapse / expand -->
        <button
          v-else
          type="button"
          :aria-label="collapsed ? '展开侧边栏' : '收起侧边栏'"
          :aria-expanded="!collapsed"
          :class="collapseButtonClasses"
          @click="
            () => {
              const isExpanding = collapsedState;
              if (!isExpanding) deactivateSearch(false);
              collapsedState = !collapsedState;
              suppressUserHover = isExpanding;
            }
          "
        >
          <RiSideBarFill :class="cx('size-5 transition-transform duration-300 ease-in-out', collapsed ? 'rtl:-scale-x-100' : '-scale-x-100 rtl:scale-x-100')" aria-hidden="true" />
        </button>
      </div>

      <div class="flex w-full flex-col gap-3">
        <!-- Quick search -->
        <template v-if="!flat && props.showSearch">
          <div
            v-if="searchActive && !collapsed"
            ref="searchField"
            class="flex w-full items-center gap-2 rounded-full bg-background-tertiary-default py-2 pe-2.5 ps-2 ring-2 ring-inset ring-border-button-active transition-[background-color,box-shadow] duration-[var(--input-transition-ms)] ease"
          >
            <RiSearchLine class="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
            <input
              ref="searchInput"
              type="search"
              aria-label="筛选导航项"
              :value="query"
              placeholder="搜索导航…"
              class="min-w-0 flex-1 bg-transparent text-body-medium text-text-primary outline-none placeholder:text-text-tertiary"
              @input="query = ($event.target as HTMLInputElement).value"
              @keydown="
                (event) => {
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    deactivateSearch(true);
                  }
                }
              "
            />
            <MeiCloseButton size="2xs" aria-label="清空搜索" class="bg-background-tertiary-hover" @click="deactivateSearch(true)" />
          </div>

          <button v-else ref="searchTrigger" type="button" aria-label="快速搜索" :title="collapsed ? '快速搜索' : undefined" :class="quickSearchClasses" @click="activateSearch">
            <span :class="cx('flex min-w-0 items-center gap-2', !collapsed && 'flex-1')">
              <RiSearchLine class="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
              <MeiDashboardCollapsible :collapsed="collapsed">
                <span class="text-body-medium whitespace-nowrap text-text-secondary">快速搜索</span>
              </MeiDashboardCollapsible>
            </span>
            <MeiDashboardCollapsible :collapsed="collapsed">
              <MeiKbd>⌘L</MeiKbd>
            </MeiDashboardCollapsible>
          </button>
        </template>

        <!-- Primary nav. The 2px inset is for the expanded rail only: the
             collapsed column is exactly as wide as a 36px item, so padding
             here pushes every item 2px right and the rail's own clip shaves
             that much off its selected fill and hover state. -->
        <nav :class="navClasses">
          <p v-if="showNoResults" class="px-2 py-3 text-body-regular text-text-tertiary">没有匹配的结果</p>
          <MeiDashboardNavItem
            v-for="item in shownItems"
            :key="item.key"
            :icon="item.icon"
            :label="item.label"
            :href="item.href"
            :is-selected="props.selected === item.key"
            :collapsed="collapsed"
          >
            <template v-if="item.badge !== undefined" #badge>
              <MeiCounter :color="props.selected === item.key ? 'primary' : 'neutral'">{{ item.badge }}</MeiCounter>
            </template>
          </MeiDashboardNavItem>
        </nav>
      </div>
    </div>

    <div class="flex w-full shrink-0 flex-col gap-3">
      <MeiThemeToggle v-if="props.showThemeToggle && collapsed" collapsed />
      <MeiThemeToggle
        v-else-if="props.showThemeToggle"
        appearance="sidebar-segmented"
        :class="flat ? '!bg-background-secondary-default' : undefined"
      />
      <!-- Secondary nav -->
      <nav class="flex w-full flex-col gap-1">
        <MeiDashboardNavItem v-if="props.showSupport && matches('帮助与支持')" :icon="RiCustomerServiceLine" label="帮助与支持" :collapsed="collapsed" @select="emit('support')" />
        <MeiDashboardNavItem v-if="props.showSettings && matches('设置')" :icon="RiSettings4Line" label="设置" :collapsed="collapsed" @select="openSettings" />
      </nav>

      <!-- Team card → opens the profile menu next to the sidebar -->
      <MeiDashboardTeamMenu v-if="props.showTeam" :collapsed="collapsed" :class="flat ? '!bg-background-secondary-default' : undefined" />
    </div>

    <MeiSettingsModal :is-open="settingsOpen" :plan-art-src="props.planArtSrc" @close="settingsOpen = false" />
  </aside>
</template>
