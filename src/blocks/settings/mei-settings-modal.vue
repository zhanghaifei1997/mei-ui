<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-modal.tsx' (MIT).
 * Figma sources: Board UI → "Settings/Profile" (node 4081:13943) and
 * "Settings/General" (node 4079:13037).
 *
 * The app-wide settings modal, opened from any sidebar's "设置" item.
 *
 * Shell (1:1 with Figma):
 *   backdrop  color/bg_separator — black at 70%.
 *   panel     871×614 (max-height 614), radius/3xl (24px), white, shadow/xs.
 *   rail      240px desktop / 192px compact, bg background/secondary, 1px right border, p 10 —
 *             same group/item recipe as the board-team dropdown menus
 *             (label pl-8, items p-8 radius/2lg icon-20 + body-medium),
 *             selected row bg background/secondary/hover.
 *   content   px 32, title row fixed,
 *             the page itself scrolls when taller than the shell (General).
 *
 * Open/close animation: the panel fades + blurs in from scale 0.85 (300ms),
 * the backdrop cross-fades; the same transition plays in reverse on close,
 * and the modal unmounts only after the exit transition finishes. A "已保存"
 * toast straddles the panel's bottom edge whenever a profile field commits.
 *
 * The shell is MeiUI's shared dialog surface (Reka's dialog underneath), so
 * focus is trapped, the page behind stops scrolling, Escape and a backdrop
 * press close, and focus returns to the trigger.
 *
 *   <MeiSettingsModal :is-open="open" default-page="profile" @close="open = false" />
 *   <MeiSettingsModal :is-open="open" plan-art-src="/brand/plan.png" @close="close">
 *     <template #marketplace>…your own pane…</template>
 *   </MeiSettingsModal>
 */
import type { IconComponent } from '@/icons';
import {
  RiBankCardLine,
  RiBookOpenLine,
  RiCodeBlock,
  RiDatabase2Line,
  RiGitMergeLine,
  RiOrganizationChart,
  RiPaletteLine,
  RiPlugLine,
  RiSchoolLine,
  RiSettings6Line,
  RiSettingsLine,
  RiToolsFill,
  RiStore2Line,
} from '@/icons/generated/index';

export type SettingsPage = 'general' | 'profile' | 'storage' | 'tools' | 'marketplace';

export interface SettingsModalProps {
  /** Controlled open state, owned by the host page, sidebar, or menu. */
  isOpen: boolean;
  /** Page selected each time the modal opens. */
  defaultPage?: SettingsPage;
  /** Optional product artwork used by the animated Current plan card. */
  planArtSrc?: string;
}

interface NavEntry {
  label: string;
  icon: IconComponent;
  /** Only pages that exist are navigable; the rest render as static rows. */
  page?: SettingsPage;
}

const NAV_GROUPS: { label: string; items: NavEntry[] }[] = [
  {
    label: '设置',
    items: [
      { label: '通用', icon: RiSettings6Line, page: 'general' },
      { label: '个人资料', icon: RiSchoolLine, page: 'profile' },
      { label: '市场', icon: RiStore2Line, page: 'marketplace' },
      { label: '外观', icon: RiPaletteLine },
      { label: '账单', icon: RiBankCardLine },
      { label: '规则与工作流', icon: RiOrganizationChart },
      { label: '工具', icon: RiToolsFill, page: 'tools' },
      { label: '存储', icon: RiDatabase2Line, page: 'storage' },
    ],
  },
  {
    label: '桌面端',
    items: [
      { label: '通用', icon: RiSettingsLine },
      { label: '插件', icon: RiPlugLine },
      { label: '开发者', icon: RiCodeBlock },
    ],
  },
  {
    label: '自定义',
    items: [
      { label: '技能', icon: RiBookOpenLine },
      { label: 'Git', icon: RiGitMergeLine },
    ],
  },
];

const PAGE_TITLES: Record<SettingsPage, string> = {
  general: '通用',
  profile: '个人资料',
  storage: '存储',
  tools: '工具',
  marketplace: '市场',
};

type SavedPhase = 'hidden' | 'shown' | 'leaving';
</script>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { DialogRoot } from 'reka-ui';
import MeiDialogSurface from '@/base/modal/mei-dialog-surface.vue';
import { RiCheckboxCircleFill, RiCloseLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import { hasSlotContent } from '@/utils/vnode';
import MeiSettingsGeneral from './mei-settings-general.vue';
import MeiSettingsProfile from './mei-settings-profile.vue';
import MeiSettingsStorage from './mei-settings-storage.vue';
import MeiSettingsTools from './mei-settings-tools.vue';

defineOptions({ name: 'MeiSettingsModal' });

const props = withDefaults(defineProps<SettingsModalProps>(), { defaultPage: 'general', planArtSrc: undefined });
const emit = defineEmits<{ close: [] }>();
const slots = defineSlots<{
  /** Optional marketplace pane, including its own fixed header and scroll region. */
  marketplace?: () => unknown;
}>();

const page = ref<SettingsPage>(props.defaultPage);

// Every open starts on the default page, at the top of its scroll region
watch(
  () => props.isOpen,
  (isOpen) => {
    if (isOpen) {
      page.value = props.defaultPage;
      contentScrolled.value = false;
    } else {
      savedPhase.value = 'hidden';
    }
  },
);

const hasMarketplace = computed(() => hasSlotContent(slots.marketplace));
const showMarketplace = computed(() => page.value === 'marketplace' && hasMarketplace.value);

// "已保存" toast — floats half-out of the panel's bottom edge for ~2s
// whenever a profile field commits a change (Enter / blur). Three phases
// so the motion is directional: it rises in from below ("hidden" starting
// offset) and keeps drifting upward while fading out ("leaving" offset).
const savedPhase = ref<SavedPhase>('hidden');
let savedTimer: ReturnType<typeof setTimeout> | undefined;

const showSavedToast = () => {
  clearTimeout(savedTimer);
  savedPhase.value = 'shown';
  savedTimer = setTimeout(() => {
    savedPhase.value = 'leaving';
    // Reset to the below-the-edge start once the fade-out finished, so the
    // next save rises in from the bottom again (invisible: opacity 0 → 0).
    savedTimer = setTimeout(() => (savedPhase.value = 'hidden'), 220);
  }, 2000);
};
onUnmounted(() => clearTimeout(savedTimer));

// Top fade over the scrolling page so rows dissolve under the title row
// instead of cutting sharply.
const contentScrolled = ref(false);

const onUpdateOpen = (open: boolean) => {
  if (!open) emit('close');
};

const railItemClasses = (selected: boolean) =>
  cx(
    'flex w-full cursor-pointer items-center gap-2 rounded-2lg p-2 text-start',
    'outline-none transition-colors duration-150 ease focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    selected ? 'bg-background-secondary-hover' : 'hover:bg-background-secondary-hover/60',
  );

const savedToastClasses = computed(() =>
  cx(
    'pointer-events-none absolute bottom-0 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1',
    'rounded-full border border-border-button-default bg-background-primary-default py-1 pe-2.5 ps-1.5 shadow-dropdown',
    'transition-[opacity,transform,filter] duration-200 ease-out',
    savedPhase.value === 'shown' && 'translate-y-1/2 opacity-100 scale-100 blur-0',
    // Starts below the resting spot, rises in; keeps drifting up on exit.
    savedPhase.value === 'hidden' && 'translate-y-[calc(50%+12px)] opacity-0 scale-90 blur-[2px]',
    savedPhase.value === 'leaving' && 'translate-y-[calc(50%-10px)] opacity-0 scale-90 blur-[2px]',
  ),
);

const titleRowClasses = computed(() => cx('flex shrink-0 items-center justify-between px-8 pt-8', page.value === 'storage' ? 'pb-1.5' : 'pb-3'));
</script>

<template>
  <DialogRoot :open="props.isOpen" @update:open="onUpdateOpen">
    <MeiDialogSurface
      overlay-class-name="mei-ui mei-island group/modal z-(--z-index-overlay) flex items-center justify-center p-4"
      backdrop-class-name="absolute inset-0 bg-black/70 transition-opacity duration-300 ease-out group-data-[entering]/modal:opacity-0 group-data-[exiting]/modal:opacity-0"
      panel-class-name="h-[614px] max-h-[calc(100dvh-32px)] w-[871px] max-w-[calc(100vw-32px)]"
      dialog-class-name="relative h-full"
      role="dialog"
      aria-label="设置"
      :exit-ms="300"
    >
      <!-- Panel. overflow-CLIP, not hidden: hidden boxes are still programmatically
           scrollable, so focusing a switch's hidden input in a row clipped by the
           inner scroller made the browser scroll-reveal it through the panel too —
           shifting the whole modal content up with no way back. clip forbids scrolling outright. -->
      <div class="relative flex h-full overflow-clip rounded-3xl bg-background-full shadow-xs">
        <!-- Nav rail — the board-team dropdown group/item recipe -->
        <nav aria-label="设置分区" class="flex w-14 shrink-0 flex-col gap-5 overflow-y-auto border-e border-separator-border bg-background-secondary-default p-2.5 sm:w-48 lg:w-60">
          <div v-for="group in NAV_GROUPS" :key="group.label" class="flex w-full flex-col gap-1.5 pt-1">
            <span class="hidden ps-2 text-body-medium text-text-secondary sm:block">{{ group.label }}</span>
            <div class="flex w-full flex-col gap-1">
              <template v-for="item in group.items" :key="`${group.label}:${item.label}`">
                <button
                  v-if="item.page !== 'marketplace' || hasMarketplace"
                  type="button"
                  :aria-label="item.label"
                  :title="item.label"
                  :aria-current="item.page !== undefined && item.page === page ? 'page' : undefined"
                  :class="railItemClasses(item.page !== undefined && item.page === page)"
                  @click="
                    if (item.page) {
                      page = item.page;
                      contentScrolled = false;
                    }
                  "
                >
                  <component :is="item.icon" class="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
                  <span :class="cx('hidden truncate text-body-medium sm:block', item.page !== undefined && item.page === page ? 'text-text-primary' : 'text-text-secondary')">
                    {{ item.label }}
                  </span>
                </button>
              </template>
            </div>
          </div>
        </nav>

        <!-- Content pane — fixed title row, scrollable page below -->
        <div class="flex min-w-0 flex-1 flex-col">
          <template v-if="showMarketplace">
            <slot name="marketplace" />
          </template>
          <template v-else>
            <!-- Storage keeps a tighter title gap: its page already carries
                 10px of scroll-safe headroom for the upload progress badge, so
                 the shared pb-3 read as a double margin above the dropzone. -->
            <div :class="titleRowClasses">
              <h2 class="text-title-3-medium text-text-primary">{{ PAGE_TITLES[page] }}</h2>
              <button
                type="button"
                aria-label="关闭设置"
                class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-background-tertiary-default text-foreground-icon-secondary transition-colors duration-150 ease hover:bg-background-tertiary-hover outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                @click="emit('close')"
              >
                <RiCloseLine class="size-4" aria-hidden="true" />
              </button>
            </div>
            <div class="relative min-h-0 flex-1">
              <div class="h-full overflow-y-auto px-8 pb-8" @scroll="contentScrolled = ($event.target as HTMLElement).scrollTop > 0">
                <MeiSettingsProfile v-if="page === 'profile'" @saved="showSavedToast" />
                <MeiSettingsStorage v-else-if="page === 'storage'" />
                <MeiSettingsTools v-else-if="page === 'tools'" />
                <MeiSettingsGeneral v-else :plan-art-src="props.planArtSrc" />
              </div>
              <!-- Progressive top fade — eases in once the page is scrolled so
                   content dissolves under the title row instead of hard-cutting. -->
              <div
                aria-hidden="true"
                :class="
                  cx(
                    'pointer-events-none absolute inset-x-0 top-0 h-10 bg-linear-to-b from-background-primary-default to-transparent',
                    'transition-opacity duration-200 ease-out',
                    contentScrolled ? 'opacity-100' : 'opacity-0',
                  )
                "
              />
            </div>
          </template>
        </div>
      </div>

      <!-- Saved toast — straddles the panel's bottom edge, half in / half out. -->
      <div aria-live="polite" :class="savedToastClasses">
        <RiCheckboxCircleFill class="size-4 shrink-0 text-lime-600" aria-hidden="true" />
        <span class="text-body-2-medium whitespace-nowrap text-text-primary">已保存</span>
      </div>
    </MeiDialogSurface>
  </DialogRoot>
</template>
