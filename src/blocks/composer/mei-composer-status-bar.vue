<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's StatusBar (the row
 * under the one-line composer).
 *
 * What a send is bound to, all in one quiet row: the branch and the project
 * folder, the agent mode (how it goes about the work), and how full the
 * context window is. The branch is text; the folder and the mode are menus
 * when there is something to choose between.
 *
 *   <MeiComposerStatusBar branch="main" project="boardui" :projects="repos" mode="agent" :context="57" />
 *   <MeiComposerStatusBar v-model:project="project" :projects="repos" v-model:mode="mode" :modes="modes" />
 */
import type { IconComponent } from '@/icons/create-icon';

export interface ComposerMode {
  id: string;
  label: string;
  icon?: IconComponent;
}

export interface ComposerStatusBarProps {
  branch?: string;
  /** The project folder (`v-model:project`). Defaults to the first of `projects`. */
  project?: string;
  defaultProject?: string;
  /** More than one makes the folder a menu. */
  projects?: string[];
  /** The agent mode's id (`v-model:mode`); see `modes`. Defaults to the first mode. */
  mode?: string;
  defaultMode?: string;
  /** More than one makes the mode a menu; one or none shows nothing. */
  modes?: ComposerMode[];
  /** Percent of the context window used. Omitted hides the gauge. */
  context?: number;
  labels?: ComposerStatusBarLabels;
}

export interface ComposerStatusBarLabels {
  projectMenu?: string;
  modeMenu?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { useControllable } from '@/aria/controllable';
import { RiCheckLine, RiFolderLine, RiGitBranchLine, RiInfinityLine } from '@/icons/generated/index';
import MeiContextRing from './mei-context-ring.vue';

defineOptions({ name: 'MeiComposerStatusBar' });

const props = withDefaults(defineProps<ComposerStatusBarProps>(), {
  branch: undefined,
  project: undefined,
  defaultProject: undefined,
  projects: () => [],
  mode: undefined,
  defaultMode: undefined,
  modes: () => [],
  context: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:project': [project: string];
  projectChange: [project: string];
  'update:mode': [mode: string];
  modeChange: [mode: string];
}>();

const DEFAULT_MODES: ComposerMode[] = [{ id: 'agent', label: '智能体', icon: RiInfinityLine }];
const modes = computed(() => (props.modes.length ? props.modes : DEFAULT_MODES));
const project = useControllable(
  () => props.project,
  () => props.defaultProject ?? props.projects[0] ?? '',
  (value) => {
    emit('update:project', value);
    emit('projectChange', value);
  },
);
const mode = useControllable(
  () => props.mode,
  () => props.defaultMode ?? modes.value[0]?.id ?? 'agent',
  (value) => {
    emit('update:mode', value);
    emit('modeChange', value);
  },
);
const currentMode = computed(() => modes.value.find((entry) => entry.id === mode.value) ?? modes.value[0]);
// Nothing to say: no row at all, not an empty one
const hasContent = computed(() => Boolean(props.branch) || Boolean(project.value) || hasModeMenu.value || props.context !== undefined);
const hasModeMenu = computed(() => modes.value.length > 1);
const hasProjectMenu = computed(() => props.projects.length > 1);
</script>

<template>
  <div v-if="hasContent" class="flex h-[26px] shrink-0 items-center justify-between gap-2">
    <div class="flex min-w-0 items-center gap-3">
      <span v-if="props.branch" class="flex min-w-0 items-center gap-1" :title="props.branch">
        <RiGitBranchLine class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
        <span class="truncate text-[13px]/[18px] font-medium whitespace-nowrap text-foreground-icon-secondary">{{ props.branch }}</span>
      </span>

      <MeiDropdown v-if="project && hasProjectMenu">
        <MeiDropdownTrigger
          :aria-label="props.labels?.projectMenu ?? '项目文件夹'"
          class="flex h-[18px] min-w-0 cursor-pointer items-center gap-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <RiFolderLine class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
          <span class="truncate text-[13px]/[18px] font-medium whitespace-nowrap text-foreground-icon-secondary">{{ project }}</span>
          <svg class="size-4 shrink-0 text-foreground-icon-secondary" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 9.5L12 14.5L17 9.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </MeiDropdownTrigger>
        <MeiDropdownPopover :aria-label="props.labels?.projectMenu ?? '项目文件夹'" placement="top start" panel-class-name="w-[200px] p-2">
          <MeiDropdownGroup>
            <MeiDropdownItem
              v-for="entry in props.projects"
              :key="entry"
              :selected="entry === project"
              class="px-2 py-1.5"
              @select="project = entry"
            >
              <RiFolderLine class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
              <span class="min-w-0 flex-1 truncate text-body-medium whitespace-nowrap text-text-primary">{{ entry }}</span>
              <RiCheckLine v-if="entry === project" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
            </MeiDropdownItem>
          </MeiDropdownGroup>
        </MeiDropdownPopover>
      </MeiDropdown>

      <span v-else-if="project" class="flex min-w-0 items-center gap-1" :title="project">
        <RiFolderLine class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
        <span class="truncate text-[13px]/[18px] font-medium whitespace-nowrap text-foreground-icon-secondary">{{ project }}</span>
      </span>
    </div>

    <div class="flex shrink-0 items-center gap-3">
      <MeiDropdown v-if="currentMode && hasModeMenu">
        <MeiDropdownTrigger
          :aria-label="props.labels?.modeMenu ?? '智能体模式'"
          class="flex h-[18px] cursor-pointer items-center gap-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <component :is="currentMode.icon ?? RiInfinityLine" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
          <span class="truncate text-[13px]/[18px] font-medium whitespace-nowrap text-foreground-icon-secondary">{{ currentMode.label }}</span>
          <svg class="size-4 shrink-0 text-foreground-icon-secondary" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 9.5L12 14.5L17 9.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </MeiDropdownTrigger>
        <MeiDropdownPopover :aria-label="props.labels?.modeMenu ?? '智能体模式'" placement="top start" panel-class-name="w-[200px] p-2">
          <MeiDropdownGroup>
            <MeiDropdownItem
              v-for="entry in modes"
              :key="entry.id"
              :selected="entry.id === currentMode.id"
              class="px-2 py-1.5"
              @select="mode = entry.id"
            >
              <component :is="entry.icon ?? RiInfinityLine" class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
              <span class="min-w-0 flex-1 truncate text-body-medium whitespace-nowrap text-text-primary">{{ entry.label }}</span>
              <RiCheckLine v-if="entry.id === currentMode.id" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
            </MeiDropdownItem>
          </MeiDropdownGroup>
        </MeiDropdownPopover>
      </MeiDropdown>

      <MeiContextRing v-if="props.context !== undefined" :value="props.context" pill />
    </div>
  </div>
</template>
