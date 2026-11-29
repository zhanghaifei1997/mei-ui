<script lang="ts">
/**
 * Ported from BoardUI 'components/application/dashboard/dashboard-user-menu.tsx' (MIT).
 * Figma source: Board UI → sidebar account menu (node 3828:3895).
 *
 * Dropdown opened from the sidebar's workspace switcher (avatar + name +
 * chevron) at the top. Floats to the right of the sidebar with the team
 * menu's surface and appear animation (white, 1px border, shadow/dropdown) in
 * BoardUI's compact dropdown: radius 14 at 4px padding. Lists the users with
 * access (20px tinted-initial avatars + name), a full-bleed divider, then
 * "添加成员" / "管理" actions.
 *
 *   <MeiDashboardUserMenu :collapsed="collapsed" />
 */
export interface DashboardUserMenuProps {
  collapsed?: boolean;
  /** Prevents expansion from creating a hover state under a stationary pointer. */
  suppressHover?: boolean;
  /** Re-arms hover after the pointer fully leaves the trigger. */
  onHoverSuppressionEnd?: () => void;
  avatarClassName?: string;
  /** Name on the trigger; also its accessible name. */
  name?: string;
}
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiPopover from '@/base/popover/mei-popover.vue';
import MeiPopoverTrigger from '@/base/popover/mei-popover-trigger.vue';
import { useDirection } from '@/foundations/direction/direction';
import { ChevronUpDownSmall } from '@/foundations/icons/chevrons';
import { cx } from '@/utils/cx';
import MeiAccountMenuContent from './mei-account-menu-content.vue';
import MeiDashboardCollapsible from './mei-dashboard-collapsible.vue';

defineOptions({ name: 'MeiDashboardUserMenu' });

const props = withDefaults(defineProps<DashboardUserMenuProps>(), {
  collapsed: false,
  suppressHover: false,
  onHoverSuppressionEnd: undefined,
  avatarClassName: undefined,
  name: '张三',
});
// A row of the account menu was pressed: what it does is the host's to decide
const emit = defineEmits<{ select: [] }>();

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

const placement = computed(() => (isMobile.value ? 'bottom start' : direction.value === 'rtl' ? 'left top' : 'right top'));

const triggerClasses = computed(() =>
  cx(
    'relative flex min-w-0 cursor-pointer items-center gap-2 rounded-full outline-none',
    'focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2',
    // Hover pill (Figma node 3829:4063): a fully-rounded 2px border/button/hover
    // outline drawn via a pseudo-element so it never shifts the layout.
    'before:pointer-events-none before:absolute before:-inset-x-1.5 before:-inset-y-[5px] before:rounded-full before:border-2 before:border-transparent before:transition-colors before:duration-150',
    !props.suppressHover && 'hover:before:border-border-sidebar-profile-hover',
    // Collapsed, the trigger takes the rail's own 36px column and centres
    // the 32px avatar in it, instead of sizing to the avatar plus a gap
    // held open for a label that's shrunk to nothing. That gap made the
    // button 42px wide in a 36px rail, which pushed its hover pill
    // off-centre and into the rail's clip.
    //
    // The pill's insets go square too: 36×32 plus the expanded 6/5 reach
    // is a 48×42 stadium, not the circle the avatar wants. 3/5 lands it
    // on 42×42.
    props.collapsed && 'w-9 justify-center gap-0 before:-inset-x-[3px]',
  ),
);

const popoverClasses =
  'w-[265px] max-w-[calc(100vw-32px)] origin-top-left overflow-y-auto rounded-[14px] border border-border-button-default bg-background-primary-default p-1 shadow-dropdown';
</script>

<template>
  <MeiPopoverTrigger v-model:is-open="isOpen">
    <button type="button" :aria-label="props.name" :class="triggerClasses" @pointerleave="props.suppressHover && props.onHoverSuppressionEnd?.()">
      <MeiAvatar size="md" color="neutral" initials="张" :class="props.avatarClassName" />
      <MeiDashboardCollapsible :collapsed="props.collapsed" expanded-class="max-w-40">
        <span class="flex items-center gap-0.5">
          <span class="text-body-medium whitespace-nowrap text-text-primary">{{ props.name }}</span>
          <ChevronUpDownSmall class="size-4 shrink-0 text-foreground-icon-tertiary" />
        </span>
      </MeiDashboardCollapsible>
    </button>
    <MeiPopover aria-label="账号菜单" :placement="placement" :offset="8" dialog-class-name="gap-0 p-0" :class="popoverClasses">
      <MeiAccountMenuContent
        @select="
          isOpen = false;
          emit('select');
        "
      />
    </MeiPopover>
  </MeiPopoverTrigger>
</template>
