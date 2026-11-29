<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's TaskList.
 *
 * The log of what an agent did with a request, written out as it happens:
 * each task is a line, the steps it took hang off that line, and the files or
 * tools a step touched show as small chips beside it. Rows land one at a time,
 * so the list reads as work being done rather than a result dumped on screen.
 *
 * Each task can be folded back up to its line — by hand, or by itself once
 * its own steps have landed (`collapse-on-complete`), so a long run closes up
 * behind itself as it goes.
 *
 * The count of landed rows can be driven from outside. A host feeding real
 * events passes `revealed` (one unit per task line, one per step) and the
 * internal timer stays out of the way.
 *
 *   <MeiTaskList :key="turnId" :tasks="tasks" collapse-on-complete @complete="answer" />
 */
import type { Component } from 'vue';

export interface TaskListChip {
  label: string;
  /** A small icon before the label, e.g. a file-type mark. */
  icon?: Component;
}

export interface AgentTaskStep {
  label: string;
  /** Resources the step touched, drawn after the label. */
  chips?: TaskListChip[];
}

export interface AgentTask {
  label: string;
  /** The task line's icon. Default a magnifier. */
  icon?: Component;
  steps: AgentTaskStep[];
}

export interface TaskListProps {
  tasks: AgentTask[];
  /** Pause before the first row lands, ms. Default 320. */
  startDelay?: number;
  /** Pause between rows, ms. Default 850. */
  stepInterval?: number;
  /**
   * Fold a task's steps away once they have landed. `true` folds each task as
   * soon as its own steps are in; `'all'` keeps every task open until the
   * whole run has landed, then folds them together.
   */
  collapseOnComplete?: boolean | 'all';
  /** Controlled count of landed units: a task line is one, each step is one. */
  revealed?: number;
  /** Run the timer. Off waits for `revealed`. Default true. */
  running?: boolean;
  labels?: TaskListLabels;
}

export interface TaskListLabels {
  /** Accessible name of a task line's fold. */
  toggle?: (label: string, expanded: boolean) => string;
}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import MeiTrailRow from '@/blocks/agent-trail/mei-trail-row.vue';
import { useTrailReveal } from '@/blocks/agent-trail/trail-reveal';
import { RiArrowDownSLine, RiArrowUpSLine, RiSearchLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiTaskList' });

const props = withDefaults(defineProps<TaskListProps>(), {
  startDelay: 320,
  stepInterval: 850,
  collapseOnComplete: false,
  revealed: undefined,
  running: true,
  labels: undefined,
});
const emit = defineEmits<{
  /** Every row has landed. */
  complete: [];
  'update:revealed': [count: number];
}>();

/** One unit per task line and one per step, in landing order. */
const units = computed(() =>
  props.tasks.flatMap((task, taskIndex) => [
    { task: taskIndex, step: -1 },
    ...task.steps.map((_, step) => ({ task: taskIndex, step })),
  ]),
);
const unitIndex = (task: number, step: -1 | number) => units.value.findIndex((unit) => unit.task === task && unit.step === step);

const trail = useTrailReveal({
  total: () => units.value.length,
  revealed: () => props.revealed,
  startDelay: props.startDelay,
  delay: () => props.stepInterval,
  running: () => props.running,
});
const shown = trail.shown;
const landed = (task: number, step: -1 | number) => shown.value > unitIndex(task, step);

watch(shown, (count) => emit('update:revealed', count));
watch(trail.done, (done) => {
  if (done) emit('complete');
});

/* ------------------------------------------------------------ folding */

/** Steps showing (true) or folded away, per task. */
const expanded = ref<boolean[]>([]);
const isExpanded = (task: number) => expanded.value[task] !== false;
// A task folded or reopened by hand is left alone by the automatic fold
const touched = new Set<number>();
const toggle = (task: number) => {
  touched.add(task);
  expanded.value = expanded.value.map((value, index) => (index === task ? !isExpanded(task) : value));
};
watch(
  () => props.tasks.length,
  (count) => {
    expanded.value = Array.from({ length: count }, () => true);
    touched.clear();
  },
  { immediate: true },
);

// Let a task's last row be read for a moment before it folds up
const FOLD_DELAY = 420;
const foldTimer = new Map<number, ReturnType<typeof setTimeout>>();
const fold = (task: number, delay = FOLD_DELAY) => {
  if (touched.has(task) || foldTimer.has(task)) return;
  foldTimer.set(
    task,
    setTimeout(() => {
      foldTimer.delete(task);
      expanded.value = expanded.value.map((value, index) => (index === task ? false : value));
    }, delay),
  );
};
const foldAll = () => props.tasks.forEach((_, task) => fold(task, FOLD_DELAY));

watch(shown, () => {
  if (!props.collapseOnComplete) return;
  if (props.collapseOnComplete === 'all') {
    if (trail.done.value) foldAll();
    return;
  }
  props.tasks.forEach((task, index) => {
    if (task.steps.length > 0 && isExpanded(index) && landed(index, task.steps.length - 1)) fold(index);
  });
});
watch(trail.controlled, (controlled) => {
  if (!controlled) {
    foldTimer.forEach((timer) => clearTimeout(timer));
    foldTimer.clear();
  }
});

const toggleLabel = (task: string, open: boolean) => props.labels?.toggle?.(task, open) ?? `${open ? '收起' : '展开'}${task}`;
</script>

<template>
  <div class="flex w-full flex-col gap-1" role="log" aria-label="任务列表">
    <!-- A div, not a section: a host's own "section" styles must not reach into the list -->
    <div v-for="(task, taskIndex) in props.tasks" :key="taskIndex" role="group" :aria-label="task.label" class="overflow-hidden">
      <button
        v-if="landed(taskIndex, -1)"
        type="button"
        :aria-expanded="isExpanded(taskIndex)"
        :aria-label="toggleLabel(task.label, isExpanded(taskIndex))"
        class="mei-trail-enter flex w-full cursor-pointer items-center gap-2 rounded-md py-0.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        @click="toggle(taskIndex)"
      >
        <span class="flex w-4 shrink-0 items-center justify-center text-foreground-icon-primary">
          <component :is="task.icon ?? RiSearchLine" class="size-4" aria-hidden="true" />
        </span>
        <span class="min-w-0 flex-1 truncate text-body-medium text-foreground-icon-secondary">{{ task.label }}</span>
        <component
          :is="isExpanded(taskIndex) ? RiArrowUpSLine : RiArrowDownSLine"
          class="size-4 shrink-0 text-foreground-icon-tertiary"
          aria-hidden="true"
        />
      </button>

      <div :class="cx('mei-trail-collapse', !isExpanded(taskIndex) && 'mei-trail-collapsed')">
        <div class="mei-trail-clip">
          <ul class="mt-0.5 ml-2 flex flex-col">
            <!-- v-if, not v-show: the row has to mount at the moment it lands for the entrance to play -->
            <template v-for="(step, stepIndex) in task.steps" :key="stepIndex">
              <MeiTrailRow v-if="landed(taskIndex, stepIndex)" :is-last="stepIndex === task.steps.length - 1" enter>
                <div class="flex items-center py-1 text-body-regular text-foreground-icon-secondary">
                  <span>{{ step.label }}</span>
                  <span
                    v-for="(chip, chipIndex) in step.chips ?? []"
                    :key="chipIndex"
                    class="mx-0.5 ml-[3px] inline-flex shrink-0 items-center gap-1 rounded-md border border-border-button-default/50 bg-background-primary-hover py-0.5 pr-1.5 pl-1"
                  >
                    <span class="flex shrink-0 items-center justify-center text-foreground-icon-secondary">
                      <component :is="chip.icon" v-if="chip.icon" class="size-3.5" aria-hidden="true" />
                    </span>
                    <span class="truncate text-caption-2-medium text-foreground-icon-primary">{{ chip.label }}</span>
                  </span>
                </div>
              </MeiTrailRow>
            </template>
          </ul>
        </div>
      </div>
    </div>
    <slot name="footer" :restart="trail.start" :complete="trail.done" />
  </div>
</template>
