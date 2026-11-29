<script lang="ts">
/**
 * Ported from BoardUI 'components/application/dashboard/dashboard-team-menu.tsx' (MIT).
 * Figma source: Board UI → sidebar profile menu (node 3823:3699).
 *
 * Dropdown opened from the sidebar's team card ("星图科技" by default). Floats to the right of
 * the sidebar: white panel, 1px border/button/default, radius 16, p 10,
 * shadow/dropdown. Header (team avatar + name/email), three grouped sections of
 * sidebar-style rows separated by full-bleed dividers, and a product + version
 * footer. Rows mirror the sidebar nav item pattern (icon + label + optional
 * counter) but use the menu tokens from Figma (text/primary label,
 * background/primary/hover on hover + the selected row).
 *
 *   <MeiDashboardTeamMenu :collapsed="collapsed" />
 *   <MeiDashboardTeamMenu name="Acme" email="hi@acme.com" :avatar-src="logo" product="Acme" />
 */
import type { IconComponent } from '@/icons';
import {
  RiBankCardLine,
  RiBankLine,
  RiBox3Line,
  RiFolder6Line,
  RiGroupLine,
  RiLogoutBoxRLine,
  RiMessage2Line,
  RiNotification3Line,
  RiPaletteLine,
  RiSchoolLine,
  RiShieldUserLine,
} from '@/icons/generated/index';

type MenuRow = {
  icon: IconComponent;
  label: string;
  badge?: string;
  isSelected?: boolean;
};

type MenuGroup = {
  id: string;
  label?: string;
  items: MenuRow[];
};

const GROUPS: MenuGroup[] = [
  {
    id: 'workspace',
    items: [
      { icon: RiBankLine, label: '查看团队资料' },
      { icon: RiFolder6Line, label: '文件夹' },
      { icon: RiMessage2Line, label: '消息', badge: '94' },
      { icon: RiGroupLine, label: '成员' },
    ],
  },
  {
    id: 'company',
    label: '公司',
    items: [
      { icon: RiBankCardLine, label: '账单' },
      { icon: RiSchoolLine, label: '公司信息' },
      { icon: RiBox3Line, label: '集成' },
    ],
  },
  {
    id: 'personal',
    label: '个人',
    items: [
      { icon: RiNotification3Line, label: '通知' },
      { icon: RiShieldUserLine, label: '账号信息' },
      { icon: RiLogoutBoxRLine, label: '退出登录' },
    ],
  },
];

export interface DashboardTeamMenuProps {
  collapsed?: boolean;
  /** Show appearance controls inside the menu instead of the sidebar. */
  showThemeToggle?: boolean;
  /** Team name on the card and in the menu header. */
  name?: string;
  email?: string;
  /** Team avatar; without it the blue "B" initial stands in. */
  avatarSrc?: string;
  /** Product name in the menu footer. */
  product?: string;
  version?: string;
}
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useAttrs } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiCounter from '@/base/badges/mei-counter.vue';
import MeiPopover from '@/base/popover/mei-popover.vue';
import MeiPopoverTrigger from '@/base/popover/mei-popover-trigger.vue';
import MeiThemeToggle from '@/blocks/theme/mei-theme-toggle.vue';
import { useDirection } from '@/foundations/direction/direction';
import { ChevronDownSmall } from '@/foundations/icons/chevrons';
import { cx } from '@/utils/cx';
import MeiDashboardCollapsible from './mei-dashboard-collapsible.vue';

defineOptions({ name: 'MeiDashboardTeamMenu' });

const props = withDefaults(defineProps<DashboardTeamMenuProps>(), {
  collapsed: false,
  showThemeToggle: false,
  name: '星图科技',
  email: 'hi@boardui.com',
  avatarSrc: '/brand/boardui_logo_circle.webp',
  product: 'BoardUI',
  version: 'v1.0.1',
});
// Every row is a real entry: a host decides what "团队设置" or "退出登录" does
const emit = defineEmits<{ select: [label: string] }>();
const attrs = useAttrs();

const direction = useDirection();
const isOpen = ref(false);

// "right" placement assumes room to the sidebar's right (true in-flow on
// desktop) — on mobile the sidebar can span the full viewport, so the
// 265px panel would render off-screen. Below sm, drop into a plain
// dropdown under the trigger instead.
const isMobile = ref(false);
let media: MediaQueryList | null = null;
const onMediaChange = (event: MediaQueryListEvent) => {
  isMobile.value = event.matches;
};
onMounted(() => {
  media = window.matchMedia('(max-width: 639px)');
  isMobile.value = media.matches;
  media.addEventListener('change', onMediaChange);
});
onUnmounted(() => media?.removeEventListener('change', onMediaChange));

const placement = computed(() => (isMobile.value ? 'bottom start' : direction.value === 'rtl' ? 'left bottom' : 'right bottom'));

const triggerClasses = computed(() =>
  cx(
    'flex cursor-pointer items-center overflow-hidden outline-none',
    'border-2 border-transparent hover:border-border-button-hover',
    'transition-[width,background-color,border-color,padding] duration-300 ease-in-out',
    'focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2',
    props.collapsed
      ? 'size-9 justify-start rounded-full bg-transparent p-0'
      : 'w-full justify-between rounded-xl bg-background-tertiary-default py-2 pe-4 ps-2.5',
    attrs.class as string | undefined,
  ),
);

const rowClasses = (isSelected: boolean | undefined) =>
  cx(
    'flex w-full cursor-pointer items-center gap-2.5 rounded-2lg p-2 text-start outline-none transition-colors',
    isSelected ? 'bg-background-primary-hover' : 'hover:bg-background-primary-hover focus-visible:bg-background-primary-hover',
  );

const popoverClasses =
  'w-[265px] max-w-[calc(100vw-32px)] origin-bottom-left overflow-y-auto rounded-2xl border border-border-button-default bg-background-primary-default p-2.5 shadow-dropdown';
</script>

<template>
  <MeiPopoverTrigger v-model:is-open="isOpen">
    <button type="button" :aria-label="props.name" :class="triggerClasses">
      <span class="flex min-w-0 items-center gap-2">
        <MeiAvatar size="md" color="blue" :src="props.avatarSrc" :alt="props.name" />
        <MeiDashboardCollapsible :collapsed="props.collapsed" expanded-class="max-w-40">
          <span class="flex min-w-0 flex-col items-start justify-center">
            <span class="text-body-medium whitespace-nowrap text-text-primary">{{ props.name }}</span>
            <span class="text-body-regular whitespace-nowrap text-text-secondary">{{ props.email }}</span>
          </span>
        </MeiDashboardCollapsible>
      </span>
      <MeiDashboardCollapsible :collapsed="props.collapsed" expanded-class="max-w-40">
        <span class="flex size-4 shrink-0 items-center justify-center rounded-[3px] bg-background-tertiary-hover">
          <ChevronDownSmall :class="cx('size-4 text-text-secondary transition-transform duration-200 ease', isOpen && 'rotate-180')" />
        </span>
      </MeiDashboardCollapsible>
    </button>

    <MeiPopover :aria-label="`${props.name} 菜单`" :placement="placement" :offset="8" dialog-class-name="gap-[7px] p-0" :class="popoverClasses">
      <!-- Header -->
      <div class="flex w-full items-center gap-2 px-2 pt-1">
        <MeiAvatar size="md" color="blue" :src="props.avatarSrc" :alt="props.name" />
        <div class="flex min-w-0 flex-col items-start justify-center">
          <span class="text-body-medium whitespace-nowrap text-text-primary">{{ props.name }}</span>
          <span class="text-body-regular whitespace-nowrap text-text-secondary">{{ props.email }}</span>
        </div>
      </div>

      <!-- Grouped sidebar-style rows -->
      <div class="flex w-full flex-col">
        <template v-for="(group, index) in GROUPS" :key="group.id">
          <div v-if="index > 0" class="-mx-2.5 my-2.5 h-px bg-border-button-default" />
          <div :class="cx('flex w-full flex-col gap-1', group.label && 'gap-1.5 pt-1')">
            <span v-if="group.label" class="px-2 text-body-medium text-text-secondary">{{ group.label }}</span>
            <div class="flex w-full flex-col gap-1">
              <button
                v-for="item in group.items"
                :key="item.label"
                type="button"
                :aria-current="item.isSelected ? 'page' : undefined"
                :class="rowClasses(item.isSelected)"
                @click="
                  isOpen = false;
                  emit('select', item.label);
                "
              >
                <span class="flex min-w-0 flex-1 items-center gap-2">
                  <component :is="item.icon" class="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
                  <span class="truncate text-body-medium text-text-primary">{{ item.label }}</span>
                </span>
                <MeiCounter v-if="item.badge" color="neutral" class="bg-team-menu-count-background text-team-menu-count-foreground">
                  {{ item.badge }}
                </MeiCounter>
              </button>
              <div v-if="props.showThemeToggle && group.id === 'personal'" class="flex w-full items-center justify-between gap-2.5 rounded-2lg px-2 py-1">
                <span class="flex min-w-0 flex-1 items-center gap-2">
                  <RiPaletteLine class="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
                  <span class="truncate text-body-medium text-text-primary">外观</span>
                </span>
                <MeiThemeToggle appearance="segmented" size="small" class="shrink-0" />
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- Footer -->
      <div class="flex w-full items-center justify-between px-2 pt-1 pb-2">
        <span class="text-body-2-medium whitespace-nowrap text-text-tertiary">{{ props.product }}</span>
        <span class="inline-flex items-center justify-center rounded-sm bg-background-tertiary-default px-1 py-px text-body-2-medium whitespace-nowrap text-text-tertiary">
          {{ props.version }}
        </span>
      </div>
    </MeiPopover>
  </MeiPopoverTrigger>
</template>
