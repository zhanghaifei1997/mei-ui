<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's AgentLimitsCard.
 *
 * What an agent has left to spend, in one small card: how full the context
 * window is, and how much of each plan limit is used.
 *
 * The context window is a single bar, split into the things that fill it —
 * messages, tools, skills — against the window's size. The header toggles a
 * breakdown: every segment with its token count, and the groups (a family of
 * tools, say) that open into their members. Segments marked `deferred` are
 * listed but not counted towards the total: they are loaded on demand.
 *
 * Below it, one row per plan limit — a five-hour window, a weekly cap — each
 * with how much is used, when it resets, and its own bar.
 *
 *   <MeiAgentLimitsCard
 *     :context="{ max: 1_000_000, segments: [{ label: '对话消息', tokens: 520_000 }] }"
 *     plan="专业版"
 *     :limits="[{ label: '5 小时限额', used: 0.38, resets: '2 小时 46 分钟后重置' }]"
 *     default-expanded
 *   />
 */
export interface ContextSegment {
  label: string;
  tokens: number;
  /** A CSS colour. Default the next of the chart palette. */
  color?: string;
  /** Listed in the breakdown but left out of the total: loaded only when needed. */
  deferred?: boolean;
}

export interface ContextGroupItem {
  label: string;
  tokens: number;
}

/** A named family of segments; its members are shown when the group is opened. */
export interface ContextGroup {
  label: string;
  tokens: number;
  items: ContextGroupItem[];
}

export interface AgentContextUsage {
  /** The window's size in tokens. */
  max: number;
  segments: ContextSegment[];
  groups?: ContextGroup[];
}

export interface AgentUsageLimit {
  label: string;
  /** Share used, 0–1. */
  used: number;
  /** When it resets, already phrased for display. */
  resets?: string;
}

export interface AgentLimitsCardProps {
  context: AgentContextUsage;
  /** The plan's name, shown over the limits. */
  plan?: string;
  /** Where the plan link goes. Without it there is no link. */
  planHref?: string;
  limits?: AgentUsageLimit[];
  /** Start with the context breakdown open. */
  defaultExpanded?: boolean;
  /** Controlled breakdown state (`v-model:expanded`). */
  expanded?: boolean;
  labels?: AgentLimitsLabels;
}

export interface AgentLimitsLabels {
  /** Title of the context section. */
  context?: string;
  /** Title of the limits section; the plan's name follows it. */
  usage?: string;
  /** Accessible name of the plan link. */
  managePlan?: string;
  /** Mark on a segment that is not counted. */
  deferred?: string;
  /** Accessible name of a group's fold. */
  group?: (label: string, open: boolean) => string;
}

/** "520k", "1M", "960": tokens in the shorthand the header and legend use. */
export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) {
    const millions = tokens / 1_000_000;
    return `${Number.isInteger(millions) ? millions : millions.toFixed(1)}M`;
  }
  if (tokens >= 1_000) return `${Math.round(tokens / 1_000)}k`;
  return String(Math.round(tokens));
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useControllable } from '@/aria/controllable';
import { useFormat } from '@/foundations/format';
import { RiArrowRightLine, RiArrowUpSLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentLimitsCard' });

const props = withDefaults(defineProps<AgentLimitsCardProps>(), {
  plan: undefined,
  planHref: undefined,
  limits: () => [],
  defaultExpanded: false,
  expanded: undefined,
  labels: undefined,
});
const emit = defineEmits<{ 'update:expanded': [value: boolean]; expandedChange: [value: boolean] }>();
const format = useFormat();

const expanded = useControllable(
  () => props.expanded,
  () => props.defaultExpanded,
  (value) => {
    emit('update:expanded', value);
    emit('expandedChange', value);
  },
);

/* ------------------------------------------------------------ colours */

/** The chart palette in the order segments take it when they name no colour. */
const PALETTE = ['color-chart-6', 'color-chart-5', 'color-chart-3', 'color-chart-4', 'color-chart-7', 'color-chart-1', 'color-chart-2'];

/**
 * A colour given as a design token reaches MeiUI namespaced: `var(--color-x)`
 * on the outside is `var(--mei-color-x)` in the compiled stylesheet. Accept
 * both spellings, so a host can write what it reads in the docs.
 */
const colorOf = (color: string | undefined, index: number) => {
  if (!color) return `var(--mei-${PALETTE[index % PALETTE.length]})`;
  return color.replace(/var\(--(?!mei-)/g, 'var(--mei-');
};

/* ------------------------------------------------------ the numbers */

/** What fills the window: deferred segments are left out, as they are not loaded. */
const countedTokens = computed(() =>
  props.context.segments.filter((segment) => !segment.deferred).reduce((sum, segment) => sum + Math.max(0, segment.tokens), 0),
);
const share = (tokens: number) => (props.context.max > 0 ? Math.max(0, Math.min(1, tokens / props.context.max)) : 0);
/** A whole-number share, as the bars show it. */
const percent = (fraction: number) => format.percent(fraction * 100, { maximumFractionDigits: 0 });

/* ------------------------------------------------------- groups */

const openGroups = ref<Record<number, boolean>>({});
const isGroupOpen = (index: number) => openGroups.value[index] === true;
const toggleGroup = (index: number) => {
  openGroups.value = { ...openGroups.value, [index]: !isGroupOpen(index) };
};

const groupLabel = (label: string, open: boolean) => props.labels?.group?.(label, open) ?? `${open ? '收起' : '展开'}${label}`;
</script>

<template>
  <section
    role="region"
    :aria-label="props.labels?.context ?? '智能体限额'"
    class="flex w-full max-w-[448px] flex-col rounded-2xl bg-background-primary-hover px-4 pt-2.5 pb-4"
  >
    <!-- Context window -->
    <button
      type="button"
      :aria-expanded="expanded"
      class="-mx-2 flex w-[calc(100%+16px)] cursor-pointer items-center justify-between gap-3 rounded-2lg px-2 py-1 text-start outline-none transition-colors hover:bg-background-primary-active focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      @click="expanded = !expanded"
    >
      <span class="text-body-medium text-foreground-icon-secondary">{{ props.labels?.context ?? '上下文窗口' }}</span>
      <span class="flex shrink-0 items-center gap-2">
        <span class="whitespace-nowrap text-body-medium text-foreground-icon-secondary">
          {{ formatTokens(countedTokens) }} / {{ formatTokens(props.context.max) }}
          <span class="text-foreground-icon-primary">({{ percent(share(countedTokens)) }})</span>
        </span>
        <component
          :is="RiArrowUpSLine"
          :class="cx('size-4 text-foreground-icon-tertiary transition-transform duration-200', !expanded && 'rotate-180')"
          aria-hidden="true"
        />
      </span>
    </button>

    <div class="mt-1.5 flex h-1.5 gap-px overflow-hidden rounded-full bg-background-primary-active" role="progressbar" :aria-valuenow="countedTokens" aria-valuemin="0" :aria-valuemax="props.context.max">
      <div
        v-for="(segment, index) in props.context.segments"
        :key="index"
        :title="`${segment.label} · ${formatTokens(segment.tokens)}`"
        class="h-full shrink-0 rounded-full transition-[width] duration-500"
        :class="segment.deferred && 'opacity-40'"
        :style="{ width: `${share(segment.tokens) * 100}%`, backgroundColor: colorOf(segment.color, index) }"
      />
    </div>

    <!-- Breakdown: every segment, then the groups that open into their members -->
    <div :class="cx('mei-trail-collapse', !expanded && 'mei-trail-collapsed')">
      <div class="mei-trail-clip">
        <dl class="flex flex-col gap-1 pt-3">
          <div v-for="(segment, index) in props.context.segments" :key="segment.label" class="flex items-center gap-2 text-body-regular" :class="segment.deferred && 'opacity-60'">
            <span aria-hidden="true" class="size-2 shrink-0 rounded-full" :style="{ backgroundColor: colorOf(segment.color, index) }" />
            <dt class="min-w-0 flex-1 truncate text-foreground-icon-secondary">
              {{ segment.label }}
              <span v-if="segment.deferred" class="ml-1 text-caption-1-regular text-foreground-icon-tertiary">（{{ props.labels?.deferred ?? '延迟加载' }}）</span>
            </dt>
            <dd class="flex shrink-0 items-center gap-2 tabular-nums">
              <span class="text-foreground-icon-tertiary">{{ formatTokens(segment.tokens) }}</span>
              <span class="w-10 text-end text-foreground-icon-secondary">{{ percent(share(segment.tokens)) }}</span>
            </dd>
          </div>

          <template v-for="(group, groupIndex) in props.context.groups ?? []" :key="group.label">
            <button
              type="button"
              :aria-expanded="isGroupOpen(groupIndex)"
              :aria-label="groupLabel(group.label, isGroupOpen(groupIndex))"
              class="mt-1 flex cursor-pointer items-center gap-2 rounded-md py-0.5 text-body-regular outline-none hover:bg-background-primary-active focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              @click="toggleGroup(groupIndex)"
            >
              <component
                :is="RiArrowRightLine"
                :class="cx('size-3.5 shrink-0 text-foreground-icon-tertiary transition-transform duration-200', isGroupOpen(groupIndex) && 'rotate-90')"
                aria-hidden="true"
              />
              <span class="min-w-0 flex-1 truncate text-start text-foreground-icon-primary">{{ group.label }}</span>
              <span class="shrink-0 text-foreground-icon-tertiary tabular-nums">{{ formatTokens(group.tokens) }}</span>
            </button>
            <div :class="cx('mei-trail-collapse', !isGroupOpen(groupIndex) && 'mei-trail-collapsed')">
              <div class="mei-trail-clip">
                <div class="flex flex-col gap-1 pt-1 pb-1 pl-7">
                  <div v-for="item in group.items" :key="item.label" class="flex items-center justify-between gap-2 text-body-regular">
                    <span class="min-w-0 truncate text-foreground-icon-secondary">{{ item.label }}</span>
                    <span class="shrink-0 text-foreground-icon-tertiary tabular-nums">{{ formatTokens(item.tokens) }}</span>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </dl>
      </div>
    </div>

    <template v-if="props.limits.length > 0">
      <div class="my-3 h-px bg-background-primary-active" aria-hidden="true" />

      <div class="flex items-center justify-between gap-3 py-1">
        <span class="truncate text-body-medium text-foreground-icon-secondary">
          {{ props.labels?.usage ?? '套餐用量' }}<template v-if="props.plan"> · {{ props.plan }}</template>
        </span>
        <a
          v-if="props.planHref"
          :href="props.planHref"
          class="flex size-6 items-center justify-center rounded-md text-foreground-icon-tertiary outline-none transition-colors hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <RiArrowRightLine class="size-4" aria-hidden="true" />
          <span class="sr-only">{{ props.labels?.managePlan ?? '管理套餐' }}</span>
        </a>
      </div>

      <ul class="flex flex-col gap-3 pt-1">
        <li v-for="limit in props.limits" :key="limit.label" class="flex flex-col gap-1.5">
          <div class="flex items-baseline justify-between gap-3">
            <span class="truncate text-body-medium text-foreground-icon-primary">{{ limit.label }}</span>
            <span class="flex shrink-0 items-baseline gap-2">
              <span v-if="limit.resets" class="text-body-regular text-foreground-icon-tertiary">{{ limit.resets }}</span>
              <span class="text-body-medium text-foreground-icon-primary tabular-nums">{{ percent(limit.used) }}</span>
            </span>
          </div>
          <div class="h-1.5 overflow-hidden rounded-full bg-background-primary-active" role="progressbar" :aria-valuenow="Math.round(limit.used * 100)" aria-valuemin="0" aria-valuemax="100" :aria-label="limit.label">
            <div class="h-full rounded-full bg-chart-6 transition-[width] duration-500" :style="{ width: `${Math.max(0, Math.min(1, limit.used)) * 100}%` }" />
          </div>
        </li>
      </ul>
    </template>
  </section>
</template>
