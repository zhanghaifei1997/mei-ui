<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's ComposerStatusTab.
 *
 * The strip along the top of the two-row composer: which branch and project
 * folder the work lands in, and how full the context window is. It is the
 * tab the panel hangs from, so it shares the panel's width less a step in on
 * each side.
 *
 * The branch is plain text (it is the host's to change); the project is a
 * menu when `projects` names more than one.
 *
 *   <MeiComposerStatusTab branch="release/2.0" project="boardui" :context="82" />
 *   <MeiComposerStatusTab :branch="branch" :project="project" :projects="projects" @project-change="setProject" :context="context" />
 */
import type { IconComponent } from '@/icons/create-icon';

export interface ComposerStatusTabProps {
  branch?: string;
  project?: string;
  /** The projects to choose from. One entry, or none, makes the project plain text. */
  projects?: string[];
  /** Percent of the context window used. Omitted hides the gauge. */
  context?: number;
  /** A leading icon for a project. Default a folder. */
  projectIcon?: IconComponent;
  labels?: ComposerStatusTabLabels;
}

export interface ComposerStatusTabLabels {
  /** Accessible name of the project menu. */
  projectMenu?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownGroup from '@/base/dropdown/mei-dropdown-group.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { RiCheckLine, RiFolderLine, RiGitBranchLine } from '@/icons/generated/index';
import MeiContextRing from './mei-context-ring.vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiComposerStatusTab', inheritAttrs: false });

const props = withDefaults(defineProps<ComposerStatusTabProps>(), {
  branch: undefined,
  project: undefined,
  projects: () => [],
  context: undefined,
  projectIcon: undefined,
  labels: undefined,
});
const emit = defineEmits<{ 'update:project': [project: string]; projectChange: [project: string] }>();
const attrs = useAttrs();

const icon = computed(() => props.projectIcon ?? RiFolderLine);
const hasMenu = computed(() => props.projects.length > 1);
const open = ref(false);
const choose = (project: string) => {
  open.value = false;
  emit('update:project', project);
  emit('projectChange', project);
};
</script>

<template>
  <div
    v-bind="attrs"
    :class="
      cx(
        'mx-7 flex h-[34px] shrink-0 items-center justify-between gap-3 rounded-t-2xl bg-background-primary-active px-2 py-1',
        attrs.class as string | undefined,
      )
    "
  >
    <div class="flex min-w-0 items-center gap-3">
      <span v-if="props.branch" class="flex min-w-0 items-center gap-1" :title="props.branch">
        <RiGitBranchLine class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
        <span class="truncate text-[13px]/[18px] font-medium whitespace-nowrap text-foreground-icon-secondary">{{ props.branch }}</span>
      </span>

      <MeiDropdown v-if="props.project && hasMenu" v-model:is-open="open">
        <MeiDropdownTrigger
          :aria-label="props.labels?.projectMenu ?? '项目文件夹'"
          class="flex h-[18px] min-w-0 cursor-pointer items-center gap-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <component :is="icon" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
          <span class="truncate text-[13px]/[18px] font-medium whitespace-nowrap text-foreground-icon-secondary">{{ props.project }}</span>
        </MeiDropdownTrigger>
        <MeiDropdownPopover :aria-label="props.labels?.projectMenu ?? '项目文件夹'" placement="bottom start" panel-class-name="w-[200px] p-2">
          <MeiDropdownGroup>
            <MeiDropdownItem v-for="entry in props.projects" :key="entry" :selected="entry === props.project" class="px-2 py-1.5" @select="choose(entry)">
              <component :is="icon" class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
              <span class="min-w-0 flex-1 truncate text-body-medium whitespace-nowrap text-text-primary">{{ entry }}</span>
              <RiCheckLine v-if="entry === props.project" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
            </MeiDropdownItem>
          </MeiDropdownGroup>
        </MeiDropdownPopover>
      </MeiDropdown>

      <span v-else-if="props.project" class="flex min-w-0 items-center gap-1" :title="props.project">
        <component :is="icon" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
        <span class="truncate text-[13px]/[18px] font-medium whitespace-nowrap text-foreground-icon-secondary">{{ props.project }}</span>
      </span>
    </div>

    <MeiContextRing v-if="props.context !== undefined" :value="props.context" />
  </div>
</template>
