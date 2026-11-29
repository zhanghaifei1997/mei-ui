<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's Questionnaire.
 *
 * Plan-mode questions, one step at a time: a card that asks its questions in
 * turn — each with a set of rows to tick (or, in single-select, to number and
 * pick), an optional free-text row, step pills, and Previous / Next. The card
 * slides between questions and resizes to each one's height.
 *
 * In multiple-select every row is a checkbox and Next moves on. In
 * single-select the rows are numbered and a pick moves on by itself after
 * `advance-delay`. The "其他" row is free text; typing in it ticks it.
 *
 * The card can own its state or take it:
 *
 *   <Questionnaire :questions="questions" @complete="(answers) => submit(answers)" />
 *   <Questionnaire v-model:step="step" v-model:answers="answers" :questions="questions" />
 *
 * `answers` is keyed by question id: `{ values: [...], other?: "…" }`.
 */
export type QuestionnaireSelect = 'multiple' | 'single';

export interface QuestionnaireOption {
  value: string;
  label: string;
  description?: string;
}

export interface QuestionnaireOther {
  /** The row's title. Default "其他". */
  label?: string;
  placeholder?: string;
}

export interface QuestionnaireQuestion {
  id: string;
  question: string;
  options: QuestionnaireOption[];
  /** Adds the free-text row. `true`, or `{ label, placeholder }`. */
  other?: boolean | QuestionnaireOther;
  /** The step pill's text; "第 N 步" when omitted. */
  stepLabel?: string;
  /** Overrides the card's `select` for this question. */
  select?: QuestionnaireSelect;
}

export interface QuestionnaireAnswer {
  /** The option values picked. Empty when the answer is the free text. */
  values: string[];
  /** The free-text answer, when the "其他" row was used. */
  other?: string;
}

export type QuestionnaireAnswers = Record<string, QuestionnaireAnswer>;

export interface QuestionnaireLabels {
  previous?: string;
  next?: string;
  /** The last step's button. Default "提交答案". */
  complete?: string;
  dismiss?: string;
  /** The nth step's pill. */
  step?: (index: number) => string;
}

export interface QuestionnaireProps {
  questions: QuestionnaireQuestion[];
  /** How rows select, unless a question says otherwise. Default `multiple`. */
  select?: QuestionnaireSelect;
  /** Pause between a single pick and moving on, ms. Default 180. */
  advanceDelay?: number;
  /** Controlled step (`v-model:step`). */
  step?: number;
  defaultStep?: number;
  /** Controlled answers (`v-model:answers`). */
  answers?: QuestionnaireAnswers;
  defaultAnswers?: QuestionnaireAnswers;
  labels?: QuestionnaireLabels;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { useControllable } from '@/aria/controllable';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiCheckboxGlyph from '@/base/checkbox/mei-checkbox-glyph.vue';
import { RiCloseLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiQuestionnaire' });

const props = withDefaults(defineProps<QuestionnaireProps>(), {
  select: 'multiple',
  advanceDelay: 180,
  step: undefined,
  defaultStep: undefined,
  answers: undefined,
  defaultAnswers: () => ({}),
  labels: undefined,
});
const emit = defineEmits<{
  'update:step': [step: number];
  'update:answers': [answers: QuestionnaireAnswers];
  /** The last step's button was pressed. */
  complete: [answers: QuestionnaireAnswers];
  /** The card's close button. The host decides what closing means. */
  dismiss: [];
}>();

const step = useControllable(() => props.step, () => props.defaultStep ?? 0, (value) => emit('update:step', value));

/* ---------------------------------------------------------- answers */

const innerAnswers = ref<QuestionnaireAnswers>({ ...props.defaultAnswers });
const answers = computed(() => props.answers ?? innerAnswers.value);
const setAnswers = (next: QuestionnaireAnswers) => {
  innerAnswers.value = next;
  emit('update:answers', next);
};

const clamp = (index: number) => Math.max(0, Math.min(index, props.questions.length - 1));
/** Shown in place of a question when there are none, so the card still renders its frame. */
const NO_QUESTION: QuestionnaireQuestion = { id: '', question: '', options: [] };
const current = computed(() => props.questions[clamp(step.value)] ?? NO_QUESTION);
const selectOf = (question: QuestionnaireQuestion) => question.select ?? props.select;
const answerOf = (id: string): QuestionnaireAnswer => answers.value[id] ?? { values: [] };
const isPicked = (question: QuestionnaireQuestion, value: string) => answerOf(question.id).values.includes(value);

let advanceTimer: ReturnType<typeof setTimeout> | undefined;
const cancelAdvance = () => clearTimeout(advanceTimer);
onBeforeUnmount(cancelAdvance);

const moveTo = (index: number) => {
  step.value = clamp(index);
};

const pick = (question: QuestionnaireQuestion, value: string) => {
  cancelAdvance();
  const before = answerOf(question.id);
  const single = selectOf(question) === 'single';
  // Single select replaces the pick and drops a typed answer; multiple toggles one value
  const values = single ? [value] : before.values.includes(value) ? before.values.filter((item) => item !== value) : [...before.values, value];
  setAnswers({ ...answers.value, [question.id]: { values, ...(single ? {} : { other: before.other }) } });
  if (single) advanceTimer = setTimeout(() => moveTo(step.value + 1), props.advanceDelay);
};

const typeOther = (question: QuestionnaireQuestion, text: string) => {
  cancelAdvance();
  const before = answerOf(question.id);
  const single = selectOf(question) === 'single';
  // Typing is choosing the free-text row: in single select that clears the pick
  const values = single ? [] : before.values;
  const next = { ...answers.value, [question.id]: { values, other: text } };
  if (!text && !values.length) delete next[question.id];
  setAnswers(next);
};

const isLast = computed(() => clamp(step.value) >= props.questions.length - 1);
const next = () => {
  if (isLast.value) emit('complete', answers.value);
  else moveTo(step.value + 1);
};

/* ------------------------------------------------- the slide between questions */

const viewport = ref<HTMLElement | null>(null);
/** Which way the card is moving: 1 forwards, -1 back. Read by the transition hooks. */
const direction = ref(1);
watch(
  () => step.value,
  (value, previous) => {
    direction.value = value >= previous ? 1 : -1;
  },
  { flush: 'sync' },
);

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const DURATION = 260;

// The viewport is clipped, and its height is tweened by hand: the question
// leaving is taken out of the flow, so the one arriving sets the new height.
const onBeforeLeave = (el: Element) => {
  const box = viewport.value;
  if (!box) return;
  box.style.height = `${box.offsetHeight}px`;
  const leaving = el as HTMLElement;
  leaving.style.position = 'absolute';
  leaving.style.inset = '0 auto auto 0';
  leaving.style.width = '100%';
};
const onEnter = (el: Element, done: () => void) => {
  const box = viewport.value;
  const target = (el as HTMLElement).offsetHeight;
  if (!box || reducedMotion()) {
    if (box) box.style.height = '';
    done();
    return;
  }
  // Force the start height to be read before it changes
  void box.offsetHeight;
  box.style.height = `${target}px`;
  const animation = el.animate(
    [{ opacity: 0, transform: `translateX(${direction.value * 16}px)` }, { opacity: 1, transform: 'translateX(0)' }],
    { duration: DURATION, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  );
  animation.onfinish = done;
};
const onLeave = (el: Element, done: () => void) => {
  if (reducedMotion()) {
    done();
    return;
  }
  el.animate(
    [{ opacity: 1, transform: 'translateX(0)' }, { opacity: 0, transform: `translateX(${direction.value * -16}px)` }],
    { duration: DURATION, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  ).onfinish = done;
};
const onAfterEnter = () => {
  if (viewport.value) viewport.value.style.height = '';
};

/* ------------------------------------------------------ the step pills */

const pills = ref<HTMLElement | null>(null);
const pillRefs = ref<HTMLElement[]>([]);
const setPillRef = (el: unknown, index: number) => {
  if (el instanceof HTMLElement) pillRefs.value[index] = el;
};
const highlight = ref({ x: 0, width: 0 });
const measurePill = () => {
  const active = pillRefs.value[clamp(step.value)];
  highlight.value = active ? { x: active.offsetLeft, width: active.offsetWidth } : { x: 0, width: 0 };
};
// Measured after the DOM is up to date, and again whenever the card is resized
watch([step, () => props.questions.length], async () => {
  await nextTick();
  measurePill();
});
let observer: ResizeObserver | null = null;
onMounted(async () => {
  await nextTick();
  measurePill();
  if (pills.value) {
    observer = new ResizeObserver(measurePill);
    observer.observe(pills.value);
  }
});
onBeforeUnmount(() => observer?.disconnect());

const pillLabel = (question: QuestionnaireQuestion, index: number) => question.stepLabel ?? props.labels?.step?.(index) ?? `第 ${index + 1} 步`;

const rowClasses = 'flex cursor-pointer items-center gap-4 rounded-2xl border border-border-button-default bg-foreground-full py-[9px] pr-[19px] pl-[11px] transition-colors hover:bg-background-primary-hover';
const hovered = ref<string | null>(null);
const focused = ref<string | null>(null);
</script>

<template>
  <div
    role="group"
    aria-label="问卷"
    class="relative flex w-full max-w-[648px] flex-col gap-2.5 rounded-[20px] bg-foreground-full p-3 shadow-[0_4px_2px_rgba(0,0,0,0.02),0_1px_0.5px_rgba(0,0,0,0.05)]"
  >
    <div ref="viewport" class="relative overflow-hidden transition-[height] duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)]">
      <Transition :css="false" @before-leave="onBeforeLeave" @enter="onEnter" @leave="onLeave" @after-enter="onAfterEnter">
        <div :key="current.id" class="flex flex-col gap-2.5">
          <p class="min-h-5 pr-7 pl-0.5 text-body-medium text-foreground-icon-primary">{{ current.question }}</p>

          <div role="group" class="flex flex-col gap-2" :aria-label="current.question">
            <template v-for="(option, index) in current.options" :key="option.value">
              <label
                :class="rowClasses"
                @mouseenter="hovered = option.value"
                @mouseleave="hovered = hovered === option.value ? null : hovered"
              >
                <input
                  :type="selectOf(current) === 'single' ? 'radio' : 'checkbox'"
                  :name="`mei-questionnaire-${current.id}`"
                  :value="option.value"
                  :checked="isPicked(current, option.value)"
                  class="sr-only"
                  @focus="focused = option.value"
                  @blur="focused = focused === option.value ? null : focused"
                  @change="pick(current, option.value)"
                />
                <span class="flex min-w-0 flex-1 flex-col">
                  <span class="text-body-medium text-foreground-icon-primary">
                    <!-- Single select numbers its rows: a pick can be made by number -->
                    <span v-if="selectOf(current) === 'single'" class="text-foreground-icon-tertiary">{{ index + 1 }}.</span>
                    {{ option.label }}
                  </span>
                  <span v-if="option.description" class="text-body-regular text-foreground-icon-secondary">{{ option.description }}</span>
                </span>
                <MeiCheckboxGlyph
                  :is-selected="isPicked(current, option.value)"
                  :is-hovered="hovered === option.value"
                  :is-focus-visible="focused === option.value"
                />
              </label>
            </template>

            <!-- The free-text row: typing in it ticks it -->
            <div v-if="current.other" :class="cx(rowClasses, 'cursor-default')">
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="text-body-medium text-foreground-icon-primary">
                  {{ (typeof current.other === 'object' && current.other.label) || '其他' }}
                </span>
                <input
                  type="text"
                  :value="answerOf(current.id).other ?? ''"
                  :placeholder="typeof current.other === 'object' ? current.other.placeholder : undefined"
                  autocomplete="off"
                  class="w-full bg-transparent text-body-regular text-foreground-icon-primary outline-none placeholder:text-foreground-icon-tertiary"
                  @input="typeOther(current, ($event.target as HTMLInputElement).value)"
                />
              </span>
              <label class="flex cursor-pointer items-center py-1">
                <input
                  type="checkbox"
                  :name="`mei-questionnaire-${current.id}`"
                  :checked="Boolean(answerOf(current.id).other)"
                  class="sr-only"
                  @change="!($event.target as HTMLInputElement).checked && typeOther(current, '')"
                />
                <MeiCheckboxGlyph :is-selected="Boolean(answerOf(current.id).other)" />
              </label>
            </div>
          </div>
        </div>
      </Transition>
    </div>

    <button
      type="button"
      :aria-label="props.labels?.dismiss ?? '关闭'"
      class="absolute top-3 right-3 flex size-5 cursor-pointer items-center justify-center rounded-full bg-background-primary-active text-foreground-icon-secondary outline-none transition-colors hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      @click="emit('dismiss')"
    >
      <RiCloseLine class="size-[11px]" aria-hidden="true" />
    </button>

    <div class="flex items-start justify-between gap-4 pt-0.5">
      <div ref="pills" role="group" aria-label="步骤" class="relative flex flex-wrap items-center gap-2">
        <!-- The pill that marks the current step slides between the buttons -->
        <span
          aria-hidden="true"
          class="absolute top-0 left-0 h-full rounded-full bg-button-ghost-disabled transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          :style="{ width: `${highlight.width}px`, transform: `translateX(${highlight.x}px)` }"
        />
        <button
          v-for="(question, index) in props.questions"
          :key="question.id"
          :ref="(el) => setPillRef(el, index)"
          type="button"
          :aria-pressed="index === clamp(step)"
          :class="
            cx(
              'relative flex h-[30px] cursor-pointer items-center gap-1 rounded-full px-2 text-body-medium outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring',
              index === clamp(step) ? 'text-border-focus-ring' : 'text-foreground-icon-secondary',
            )
          "
          @click="moveTo(index)"
        >
          {{ pillLabel(question, index) }}
        </button>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <MeiButton variant="secondary" size="small" :disabled="clamp(step) === 0" @click="moveTo(step - 1)">
          {{ props.labels?.previous ?? '上一步' }}
        </MeiButton>
        <MeiButton size="small" @click="next">{{ isLast ? (props.labels?.complete ?? '提交答案') : (props.labels?.next ?? '下一步') }}</MeiButton>
      </div>
    </div>
  </div>
</template>
