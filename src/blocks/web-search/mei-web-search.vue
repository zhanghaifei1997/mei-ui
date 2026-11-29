<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's WebSearch.
 *
 * The research trail an agent leaves while it works: the searches it ran, the
 * queries it typed, and the sources it opened, drawn as a list under a summary
 * line. A step that found sources gets a second row a beat later — a strip of
 * site marks that unfolds into the links — so "5 条结果" turns into something
 * the reader can check.
 *
 * Rows land one at a time. Each step says how long the trail dwells on it
 * (`dwell`), or the host drives the count itself with `revealed` — one unit
 * per row, and a step with sources is two: the step, then its sources.
 *
 *   const steps = [
 *     { label: '执行了 3 次搜索', icon: RiSearchLine, heading: true, dwell: 2200 },
 *     { label: '在 X 上搜索', query: '设计令牌', brand: 'x', meta: '7 条帖子', dwell: 1900 },
 *     { label: '阅读各团队的付费方案', meta: '5 条结果', sources, dwell: 2400 },
 *   ];
 *   <MeiWebSearch :steps="steps" />
 */
import type { Component } from 'vue';

export interface WebSearchSource {
  title: string;
  domain: string;
  /** Where the link goes. Without it the row is shown but is not a link. */
  href?: string;
  /** A brand id MeiUI has a logo for; anything else shows a globe. */
  brand?: string;
}

export interface WebSearchStep {
  label: string;
  /**
   * A summary line rather than a step: nothing hangs off it, the steps after it
   * hang off the line above. The first row is one by nature.
   */
  heading?: boolean;
  /** The site the step ran on: a brand id MeiUI has a logo for. */
  brand?: string;
  /** Drawn instead of a brand mark, for a step that ran on no site in particular. */
  icon?: Component;
  /** The query the agent typed, in monospace after the label. */
  query?: string;
  /** A short result count at the end of the row, e.g. "5 条结果". */
  meta?: string;
  /** Sources the step opened. Adds a second row. */
  sources?: WebSearchSource[];
  /** How long the trail waits on this step before moving on, ms. Default 1900. */
  dwell?: number;
}

export interface WebSearchProps {
  steps: WebSearchStep[];
  /** Controlled count of landed rows. */
  revealed?: number;
  /** Pause before the first row lands, ms. Default 0. */
  startDelay?: number;
  /** Dwell for a step that names none, ms. Default 1900. */
  dwell?: number;
  /** Sources rows start unfolded. */
  defaultExpanded?: boolean;
  labels?: WebSearchLabels;
}

export interface WebSearchLabels {
  /** The toggle in front of the site marks. Default "来源". */
  sources?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import MeiBrandMark from '@/blocks/brand-mark/mei-brand-mark.vue';
import MeiTrailRow from '@/blocks/agent-trail/mei-trail-row.vue';
import { useTrailReveal } from '@/blocks/agent-trail/trail-reveal';
import { RiArrowDownSLine, RiArrowUpSLine, RiLightbulbLine, RiSearchLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiWebSearch' });

const props = withDefaults(defineProps<WebSearchProps>(), {
  revealed: undefined,
  startDelay: 0,
  dwell: 1900,
  defaultExpanded: false,
  labels: undefined,
});
const emit = defineEmits<{ complete: []; 'update:revealed': [count: number] }>();

/** One unit per row, in landing order: a step, then its sources row if it has one. */
const units = computed(() =>
  props.steps.flatMap((step, index) => [
    { step: index, part: 'row' as const },
    ...(step.sources?.length ? [{ step: index, part: 'sources' as const }] : []),
  ]),
);
const unitIndex = (step: number, part: 'row' | 'sources') => units.value.findIndex((unit) => unit.step === step && unit.part === part);

/**
 * A step that found sources lands its sources row a beat later — the step is
 * read first, then "and here is where it looked" — before the step's own dwell.
 */
const SOURCES_BEAT = 260;

const trail = useTrailReveal({
  total: () => units.value.length,
  revealed: () => props.revealed,
  startDelay: props.startDelay,
  delay: (index) => {
    const unit = units.value[index];
    if (!unit) return props.dwell;
    if (unit.part === 'sources') return SOURCES_BEAT;
    // How long the trail waited on the step before this one (skipping its sources row)
    let previous = index - 1;
    while (previous >= 0 && units.value[previous]?.part === 'sources') previous -= 1;
    return props.steps[units.value[previous]?.step ?? 0]?.dwell ?? props.dwell;
  },
  running: () => true,
});
const shown = trail.shown;
const landed = (step: number, part: 'row' | 'sources') => shown.value > unitIndex(step, part);

watch(shown, (count) => emit('update:revealed', count));
watch(trail.done, (done) => {
  if (done) emit('complete');
});

/** A step's icon: its site's logo, or the icon it named, or a bulb for "had an idea". */
const iconOf = (step: WebSearchStep): Component => step.icon ?? (step.heading ? RiSearchLine : RiLightbulbLine);

/* ------------------------------------------------------ sources rows */

const open = ref<Record<number, boolean>>({});
watch(
  () => props.defaultExpanded,
  (value) => {
    open.value = value ? Object.fromEntries(props.steps.map((_, index) => [index, true])) : {};
  },
  { immediate: true },
);
const isOpen = (step: number) => open.value[step] === true;
const toggle = (step: number) => {
  open.value = { ...open.value, [step]: !isOpen(step) };
};
</script>

<template>
  <div class="mx-auto flex w-full max-w-[560px] flex-col" role="log" aria-label="网页搜索">
    <ul class="flex flex-col">
      <template v-for="(step, index) in props.steps" :key="index">
        <MeiTrailRow
          v-if="landed(index, 'row')"
          :connector="!step.heading && index > 0"
          :is-last="!step.sources?.length && index === props.steps.length - 1"
          enter
        >
          <div :class="cx('flex gap-2 py-1', step.heading ? 'items-center' : 'items-start')">
            <span :class="cx('flex w-4 shrink-0 items-center justify-center', step.heading ? 'text-foreground-icon-primary' : 'mt-0.5 text-foreground-icon-primary')">
              <MeiBrandMark v-if="step.brand" :brand="step.brand" :size="16" :bordered="false" />
              <component :is="iconOf(step)" v-else class="size-4" aria-hidden="true" />
            </span>
            <p class="min-w-0 flex-1 text-body-regular text-foreground-icon-secondary">
              <span>{{ step.label }}</span>
              <span v-if="step.query" class="ml-1.5 font-mono text-caption-1-regular text-foreground-icon-tertiary">{{ step.query }}</span>
            </p>
            <span v-if="step.meta" class="shrink-0 pt-px text-body-regular text-foreground-icon-tertiary">{{ step.meta }}</span>
          </div>
        </MeiTrailRow>

        <!-- The sources hang off their step: a nested list with connectors of its own -->
        <ul v-if="step.sources?.length && landed(index, 'sources')" class="mei-trail-enter ml-2 flex flex-col">
          <MeiTrailRow :is-last="index === props.steps.length - 1" enter>
            <div class="py-1">
              <button
                type="button"
                :aria-expanded="isOpen(index)"
                class="flex cursor-pointer items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                @click="toggle(index)"
              >
                <span class="text-body-regular text-foreground-icon-secondary">{{ props.labels?.sources ?? '来源' }}</span>
                <span class="ml-2 flex items-center">
                  <MeiBrandMark
                    v-for="(source, sourceIndex) in step.sources"
                    :key="sourceIndex"
                    :brand="source.brand"
                    :size="20"
                    class="-mr-1.5"
                    :class="sourceIndex === step.sources.length - 1 && 'mr-0'"
                  />
                </span>
                <component
                  :is="isOpen(index) ? RiArrowUpSLine : RiArrowDownSLine"
                  class="ml-1.5 size-4 text-foreground-icon-tertiary"
                  aria-hidden="true"
                />
              </button>
              <div :class="cx('mei-trail-collapse', !isOpen(index) && 'mei-trail-collapsed')">
                <div class="mei-trail-clip">
                  <ul class="flex flex-col">
                    <li v-for="(source, sourceIndex) in step.sources" :key="sourceIndex">
                      <component
                        :is="source.href ? 'a' : 'div'"
                        :href="source.href"
                        :target="source.href ? '_blank' : undefined"
                        :rel="source.href ? 'noreferrer' : undefined"
                        class="flex cursor-pointer items-center gap-2 rounded-md px-1 py-1 outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                      >
                        <MeiBrandMark :brand="source.brand" :size="20" :label="source.title" />
                        <span class="min-w-0 flex-1 truncate text-body-regular text-foreground-icon-secondary">{{ source.title }}</span>
                        <span class="shrink-0 font-mono text-caption-1-regular text-foreground-icon-tertiary">{{ source.domain }}</span>
                      </component>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </MeiTrailRow>
        </ul>
      </template>
    </ul>
    <slot name="footer" :restart="trail.start" :complete="trail.done" />
  </div>
</template>
