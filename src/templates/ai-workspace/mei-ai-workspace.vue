<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's AI Chat shell.
 *
 * The three panes of an agent workspace: the navigation on the left, the
 * conversation in the middle — its heading, the thread, the composer — and a
 * side panel of fixed width with tabs (changes, code, a preview). The shell is
 * its own container: the navigation shows once the shell is 1024px wide (a
 * drawer below that), the panel once it is 1280px, whatever the window around
 * it does — so it lays out the same inside a floating assistant window.
 *
 *   <MeiAiWorkspace title="深色模式令牌" :tabs="[{ id: 'changes', label: '更改' }]" v-model:tab="tab">
 *     <template #sidebar><MeiAiSidebar … /></template>
 *     <template #thread>…</template>
 *     <template #composer>…</template>
 *     <template #panel="{ tab }">…</template>
 *   </MeiAiWorkspace>
 *
 * Internal: MeiAiChat and MeiAiImageGeneration fill it. It stands as tall as
 * `--mei-template-preview-height` (760px unless the host sets it higher up).
 */
import type { IconComponent } from '@/icons/create-icon';
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';

export interface AiWorkspaceTab {
  id: string;
  label: string;
  icon?: IconComponent;
}

export interface AiWorkspaceProps {
  title: string;
  crumbs?: PageHeaderCrumb[];
  tabs?: AiWorkspaceTab[];
  /** The side panel's chosen tab (`v-model:tab`). */
  tab?: string;
  defaultTab?: string;
  /** Fill the container's height instead of the preview height. */
  contained?: boolean;
  /** `false` hides the navigation rail and the button that opens it as a drawer. Default true (with a `sidebar` slot). */
  showSidebar?: boolean;
  /** `false` hides the side panel, whatever `tabs` says. Default true. */
  showPanel?: boolean;
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useSlots } from 'vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiDrawer from '@/base/drawer/mei-drawer.vue';
import MeiTab from '@/base/tabs/mei-tab.vue';
import MeiTabList from '@/base/tabs/mei-tab-list.vue';
import MeiTabs from '@/base/tabs/mei-tabs.vue';
import { useControllable } from '@/aria/controllable';
import { RiMenuLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import MeiPageHeader from '@/templates/app-shell/mei-page-header.vue';

defineOptions({ name: 'MeiAiWorkspace' });

const props = withDefaults(defineProps<AiWorkspaceProps>(), {
  crumbs: () => [],
  tabs: () => [],
  tab: undefined,
  defaultTab: undefined,
  contained: false,
  showSidebar: true,
  showPanel: true,
  ariaLabel: undefined,
});
const emit = defineEmits<{
  'update:tab': [id: string];
  tabChange: [id: string];
  navigate: [crumb: PageHeaderCrumb];
}>();
const slots = useSlots();

const tab = useControllable<string>(
  () => props.tab,
  () => props.defaultTab ?? props.tabs[0]?.id ?? '',
  (next) => {
    emit('update:tab', next);
    emit('tabChange', next);
  },
);
const navOpen = ref(false);
// Without a sidebar to show there is no rail to keep, nor a drawer to open. The slot is scoped, so it
// is only looked up, never called to find out whether it renders anything
const showNavigation = computed(() => props.showSidebar && typeof slots.sidebar === 'function');
const PANEL = 'flex w-[420px] shrink-0 flex-col overflow-hidden rounded-3xl border border-border-button-white bg-background-secondary-default shadow-sidebar';
</script>

<template>
  <div
    :class="
      cx(
        '@container flex w-full min-w-0 gap-3 bg-background-primary-default p-3',
        props.contained ? 'h-full min-h-0' : 'h-[var(--mei-template-preview-height)]',
      )
    "
  >
    <!-- Navigation: a rail of its own once the shell is @5xl wide, a drawer below that -->
    <div v-if="showNavigation" class="hidden w-[272px] shrink-0 @5xl:block">
      <slot name="sidebar" />
    </div>

    <!-- The conversation -->
    <div class="flex h-full min-w-0 flex-1 flex-col gap-3 overflow-hidden rounded-3xl border border-border-button-white bg-background-secondary-default p-3 shadow-sidebar" :aria-label="props.ariaLabel ?? props.title">
      <div class="flex items-center gap-2">
        <MeiIconButton v-if="showNavigation" class="@5xl:hidden" :icon="RiMenuLine" aria-label="打开导航" @click="navOpen = true" />
        <div class="min-w-0 flex-1">
          <MeiPageHeader :crumbs="props.crumbs" :title="props.title" @navigate="emit('navigate', $event)">
            <template #actions><slot name="actions" /></template>
          </MeiPageHeader>
        </div>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]">
        <slot name="thread" />
      </div>

      <slot name="composer" />
    </div>

    <!-- The side panel: tabs along the top, fixed width, shown once the shell is @7xl wide -->
    <aside v-if="props.showPanel && props.tabs.length" :class="cx(PANEL, 'hidden @7xl:flex')" aria-label="工作区面板">
      <div class="border-b border-border-button-default px-2">
        <MeiTabs v-model="tab" class="w-full">
          <MeiTabList aria-label="工作区面板">
            <MeiTab v-for="entry in props.tabs" :key="entry.id" :value="entry.id" :icon="entry.icon">{{ entry.label }}</MeiTab>
          </MeiTabList>
        </MeiTabs>
      </div>
      <div class="min-h-0 flex-1 overflow-auto">
        <slot name="panel" :tab="tab" />
      </div>
    </aside>

    <MeiDrawer v-if="showNavigation" v-model:open="navOpen" placement="start" size="sm" aria-label="导航" class-name="p-3">
      <div class="h-full"><slot name="sidebar" :mobile="true" /></div>
    </MeiDrawer>
  </div>
</template>
