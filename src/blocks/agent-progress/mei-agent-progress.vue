<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's AgentProgress.
 *
 * A plan running step by step: the steps are listed in a small card, each one
 * turns active in turn, and the header counts down what is left. Done steps
 * are struck through, the active one is ringed and shimmering, the rest wait
 * with a dashed marker. When the last step lands the card holds for a moment
 * and then reports `finished` — the host's cue to answer.
 *
 * The card runs on its own clock, for a scripted demo. A host driving real
 * work folds the card down (`collapsed`) or hides it and shows its own list.
 *
 *   <MeiAgentProgress :steps="['阅读项目', '规划改动', '编写实现']" @finished="answer" />
 *   <MeiAgentProgress :key="turnId" :steps="steps" :step-duration="2400" />
 */
export interface AgentProgressProps {
  /** The steps in the order they run. */
  steps: string[];
  /** How long each step stays the active one, ms. Default 1600. */
  stepDuration?: number;
  /** Pause between the last step landing and `finished`, ms. Default 600. */
  completionDelay?: number;
  /** Start folded down to the header. */
  defaultCollapsed?: boolean;
  /** Controlled fold state (`v-model:collapsed`). */
  collapsed?: boolean;
  /** Run the clock. Off leaves every step waiting. Default true. */
  running?: boolean;
  /** The step the trail starts on: steps before it count as done. Default 0. */
  startStep?: number;
  /** Overrides for the header copy. */
  labels?: AgentProgressLabels;
}

export interface AgentProgressLabels {
  /** The count still to do. */
  remaining?: (count: number) => string;
  /** Every step is done. */
  done?: string;
  /** Fold the steps away. */
  minimize?: string;
  /** Show the steps again. */
  expand?: string;
}

export type AgentStepState = 'pending' | 'active' | 'done';
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useControllable } from '@/aria/controllable';
import { RiCheckboxCircleFill } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentProgress' });

const props = withDefaults(defineProps<AgentProgressProps>(), {
  stepDuration: 1600,
  completionDelay: 600,
  defaultCollapsed: false,
  collapsed: undefined,
  running: true,
  startStep: 0,
  labels: undefined,
});
const emit = defineEmits<{
  /** A step became the active one. */
  step: [index: number];
  /** The last step landed and the completion pause is over. */
  finished: [];
  'update:collapsed': [value: boolean];
}>();
const collapsed = useControllable(() => props.collapsed, () => props.defaultCollapsed, (value) => emit('update:collapsed', value));

/* ------------------------------------------------------------- the clock */

/** Steps that have landed. The active step is the one at this index. */
const landed = ref(0);
const completed = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
// Bumped on every stop/start, so a timer that was already queued knows it is stale
let run = 0;

const stop = () => {
  run += 1;
  clearTimeout(timer);
};
const after = (ms: number, callback: () => void) => {
  const current = run;
  timer = setTimeout(() => {
    if (current === run) callback();
  }, ms);
};
const tick = () => {
  if (landed.value < props.steps.length) {
    emit('step', landed.value);
    after(props.stepDuration, () => {
      landed.value += 1;
      tick();
    });
  } else if (!completed.value) {
    completed.value = true;
    after(props.completionDelay, () => emit('finished'));
  }
};
/** Start over: `startStep` steps count as already done. */
const start = () => {
  stop();
  landed.value = Math.max(0, Math.min(props.startStep, props.steps.length));
  completed.value = landed.value >= props.steps.length && props.steps.length > 0;
  if (props.running) tick();
};

onMounted(start);
onUnmounted(stop);
watch(() => props.running, (running) => (running ? start() : stop()));
watch(() => [props.steps.length, props.startStep], start);

const remaining = computed(() => props.steps.length - landed.value);
// Nothing is "active" while the clock is stopped: the next step simply waits
const stateOf = (index: number): AgentStepState =>
  index < landed.value ? 'done' : index === landed.value && props.running && !completed.value ? 'active' : 'pending';

const header = computed(() => {
  if (completed.value) return props.labels?.done ?? '已完成';
  const count = remaining.value;
  return props.labels?.remaining?.(count) ?? `剩余 ${count} 步`;
});

/** How far round the header ring is: landed steps over the lot. */
const RING_RADIUS = 6;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const ringProgress = computed(() => (props.steps.length ? landed.value / props.steps.length : 0));
</script>

<template>
  <div
    role="region"
    aria-label="进度"
    :class="
      cx(
        'relative w-fit max-w-full overflow-hidden rounded-2lg border border-border-button-default bg-foreground-full px-2.5 pt-2 pb-2.5 shadow-xs',
      )
    "
  >
    <div class="flex h-5 items-center pl-1">
      <!-- The ring fills as steps land, and turns while the clock runs -->
      <span class="flex w-6 shrink-0 items-center">
        <RiCheckboxCircleFill v-if="completed" class="size-4 text-foreground-icon-tertiary" aria-hidden="true" />
        <svg v-else class="size-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <circle cx="8" cy="8" :r="RING_RADIUS" class="text-foreground-icon-quaternary" stroke="currentColor" stroke-width="2" />
          <circle
            cx="8"
            cy="8"
            :r="RING_RADIUS"
            class="origin-center text-foreground-icon-primary animate-spin [animation-duration:2.4s] [animation-direction:reverse]"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            :stroke-dasharray="`${RING_LENGTH * ringProgress} ${RING_LENGTH}`"
          />
        </svg>
      </span>
      <span class="min-w-0 flex-1 truncate text-body-medium text-foreground-icon-secondary" aria-live="polite">{{ header }}</span>
      <button
        type="button"
        :aria-label="collapsed ? (props.labels?.expand ?? '展开步骤') : (props.labels?.minimize ?? '收起步骤')"
        :aria-expanded="!collapsed"
        class="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md outline-none transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        @click="collapsed = !collapsed"
      >
        <!-- A small tile with bars in it: one bar to fold, two to unfold -->
        <span class="flex size-[18px] flex-col items-center justify-center gap-[3px] rounded-[4px] bg-foreground-icon-quaternary">
          <span class="h-0.5 w-3 rounded-[3px] bg-foreground-icon-secondary" />
          <span v-if="collapsed" class="h-0.5 w-3 rounded-[3px] bg-foreground-icon-secondary" />
        </span>
      </button>
    </div>

    <div :class="cx('mei-trail-collapse', collapsed && 'mei-trail-collapsed')">
      <div class="mei-trail-clip">
        <ol class="flex w-full flex-col gap-1.5 pt-4">
          <li
            v-for="(step, index) in props.steps"
            :key="index"
            :data-state="stateOf(index)"
            :class="
              cx(
                'relative flex h-8 items-center gap-2 rounded-full px-1',
                // The active step is ringed, and its content nudged in so the
                // marker sits clear of the ring
                stateOf(index) === 'active' && 'pr-[13px] pl-[9px]',
              )
            "
          >
            <span v-if="stateOf(index) === 'active'" aria-hidden="true" class="pointer-events-none absolute inset-0 rounded-full border border-border-button-default" />
            <span class="flex w-3.5 shrink-0 items-center justify-center">
              <RiCheckboxCircleFill v-if="stateOf(index) === 'done'" class="size-[15px] text-foreground-icon-tertiary" aria-hidden="true" />
              <svg v-else-if="stateOf(index) === 'active'" class="size-3.5 animate-spin" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <circle cx="7" cy="7" r="6" class="text-foreground-icon-quaternary" stroke="currentColor" stroke-width="2" />
                <path d="M13 7A6 6 0 0 0 7 1" class="text-foreground-icon-primary" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
              </svg>
              <svg v-else class="size-3.5 text-foreground-icon-quaternary" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <circle cx="7" cy="7" r="6" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2.4" />
              </svg>
            </span>
            <span
              :class="
                cx(
                  'min-w-0 flex-1 truncate text-body-medium text-foreground-icon-secondary',
                  stateOf(index) === 'done' && 'line-through decoration-1 decoration-foreground-icon-secondary/80',
                  // The class is the MIT stylesheet's own shimmer (globals.css)
                  stateOf(index) === 'active' && 'agent-progress-loading-text',
                )
              "
            >
              {{ step }}
            </span>
          </li>
        </ol>
      </div>
    </div>
  </div>
</template>
