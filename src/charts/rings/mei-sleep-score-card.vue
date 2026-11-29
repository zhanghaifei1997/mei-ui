<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's SleepScoreCard.
 *
 * A sleep score for a health dashboard: a ring in as many segments as there
 * are measures, each a share of the possible score and filled to the points
 * it earned, the total in the middle and the grade beside the title. The
 * rows under the ring spell the measures out; hovering one focuses its
 * segment. A stepper moves a period at a time.
 *
 *   const metrics = [
 *     { label: "睡眠时长", detail: "6小时40分", score: 41, max: 50, color: "chart-5" },
 *     { label: "作息", detail: "晚睡 15 分钟", score: 24, max: 30, color: "chart-3" },
 *   ];
 *   <MeiSleepScoreCard :metrics="metrics" />
 *   <MeiSleepScoreCard v-model:range="week" :ranges="weeks" :grade="(total) => grades[total]" />
 */
import type { ChartColor, ChartRange } from '@/charts/shared/chart-card-types';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';

export interface SleepScoreMetric {
  label: string;
  /** A note after the label: "6小时40分". */
  detail?: string;
  score: number;
  /** The points this measure can earn. */
  max: number;
  color?: ChartColor;
}

export interface SleepScoreRange extends ChartRange {
  metrics: SleepScoreMetric[];
}

export interface SleepScoreCardProps {
  metrics?: SleepScoreMetric[];
  title?: string;
  /** The word for the score. Default by its share of what was possible. */
  grade?: (total: number, possible: number) => string;
  range?: string;
  ranges?: SleepScoreRange[];
  defaultRange?: string;
  /** The control a card with `ranges` shows. Default `stepper`. */
  control?: ChartRangeControl;
  ariaLabel?: string;
  labels?: ChartCardShellLabels;
}

const measure = (label: string, color: ChartColor, detail: string, score: number, max: number): SleepScoreMetric => ({ label, color, detail, score, max });

/** Three demo weeks. */
export const SLEEP_SCORE_RANGES: SleepScoreRange[] = [
  {
    id: 'w1',
    label: '6月15日–6月21日',
    metrics: [measure('睡眠时长', 'chart-5', '6小时05分', 36, 50), measure('作息', 'chart-3', '晚睡 35 分钟', 22, 30), measure('睡眠中断', 'chart-6', '醒来 4 次', 16, 20)],
  },
  {
    id: 'w2',
    label: '6月22日–6月28日',
    metrics: [measure('睡眠时长', 'chart-5', '6小时40分', 41, 50), measure('作息', 'chart-3', '晚睡 15 分钟', 24, 30), measure('睡眠中断', 'chart-6', '醒来 3 次', 18, 20)],
  },
  {
    id: 'w3',
    label: '6月29日–7月5日',
    metrics: [measure('睡眠时长', 'chart-5', '7小时25分', 47, 50), measure('作息', 'chart-3', '准时入睡', 27, 30), measure('睡眠中断', 'chart-6', '醒来 2 次', 19, 20)],
  },
];
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { arcPath, clamp } from '@/charts/shared/chart-geometry';
import { chartColor, trackColor } from '@/charts/shared/chart-card-types';
import MeiChartCardShell from '@/charts/shared/mei-chart-card-shell.vue';
import { useChartRange } from '@/charts/shared/use-chart-range';

defineOptions({ name: 'MeiSleepScoreCard' });

const props = withDefaults(defineProps<SleepScoreCardProps>(), {
  metrics: () => [],
  title: undefined,
  grade: undefined,
  range: undefined,
  ranges: undefined,
  defaultRange: 'w2',
  control: 'stepper',
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  hover: [index: number | null];
}>();

const period = useChartRange(props, (id) => {
  emit('update:range', id);
  emit('rangeChange', id);
}, () => (props.metrics.length ? undefined : SLEEP_SCORE_RANGES));
const range = computed(() => period.current.value);
const metrics = computed<SleepScoreMetric[]>(() => range.value?.metrics ?? props.metrics);

/* Scores */
const total = computed(() => metrics.value.reduce((sum, metric) => sum + metric.score, 0));
const possible = computed(() => metrics.value.reduce((sum, metric) => sum + metric.max, 0));
const defaultGrade = (score: number, outOf: number) => {
  const share = outOf > 0 ? score / outOf : 0;
  return share >= 0.9 ? '优秀' : share >= 0.8 ? '良好' : share >= 0.7 ? '一般' : '较差';
};
const grade = computed(() => (props.grade ?? defaultGrade)(total.value, possible.value));

/* Hover: a segment or its row; the host hears of each change */
const hovered = ref<number | null>(null);
const setHovered = (index: number | null) => {
  hovered.value = index;
  emit('hover', index);
};
const caption = computed(() => (hovered.value !== null ? metrics.value[hovered.value]?.label : undefined));

/* Geometry: one ring, a segment per measure, a gap between each; each segment filled to its score */
const RADIUS = 80;
const THICKNESS = 20;
const segments = computed(() => {
  const list = metrics.value;
  const count = list.length;
  // Round caps reach half a stroke beyond each end: a gap has to clear two of them, plus a little air
  const gap = count > 1 ? ((THICKNESS + 4) / RADIUS) * (180 / Math.PI) : 0;
  const span = 360 - gap * count;
  let cursor = 0;
  return list.map((metric, index) => {
    const share = possible.value > 0 ? metric.max / possible.value : 1 / count;
    // A segment never shorter than its own caps, or it would be a dot
    const length = Math.max(share * span, (THICKNESS / RADIUS) * (180 / Math.PI));
    const filled = clamp(metric.max > 0 ? metric.score / metric.max : 0, 0, 1) * length;
    const from = cursor;
    cursor += length + gap;
    const color = chartColor(metric.color, index);
    return {
      ...metric,
      color,
      activeColor: chartColor(metric.color, index, true),
      track: arcPath(100, 100, RADIUS, from, from + length),
      fill: arcPath(100, 100, RADIUS, from, from + filled),
      progress: (filled / 360) * 100,
      current: hovered.value === index,
      dimmed: hovered.value !== null && hovered.value !== index,
    };
  });
});
const title = computed(() => props.title ?? '睡眠得分');
</script>

<template>
  <MeiChartCardShell
    :title="title"
    :value="grade"
    :caption="caption"
    :range="period.pill.value"
    :ranges="period.options.value"
    :control="props.control"
    :aria-label="props.ariaLabel ?? title"
    :labels="props.labels"
    @update:range="period.select($event)"
    @range-change="(id) => emit('rangeChange', id)"
  >
    <div class="flex w-full justify-center py-1">
      <svg viewBox="0 0 200 200" class="block w-full max-w-[260px] overflow-visible" role="img" :aria-label="props.ariaLabel ?? title">
        <g
          v-for="(segment, index) in segments"
          :key="segment.label"
          class="mei-chart-mark"
          :class="segment.dimmed && 'mei-chart-dimmed'"
          @mouseenter="setHovered(index)"
          @mouseleave="setHovered(null)"
        >
          <path :d="segment.track" fill="none" :stroke="trackColor(segment.color)" :stroke-width="THICKNESS" stroke-linecap="round" />
          <path
            v-if="segment.fill"
            :d="segment.fill"
            fill="none"
            :stroke="segment.current ? segment.activeColor : segment.color"
            :stroke-width="THICKNESS"
            stroke-linecap="round"
            pathLength="100"
            stroke-dasharray="100"
            class="mei-chart-ring-fill"
            :style="{ '--mei-ring-progress': segment.progress }"
          />
        </g>
        <text x="100" y="104" text-anchor="middle" dominant-baseline="middle" class="mei-chart-centre">{{ total }}</text>
      </svg>
    </div>

    <!-- The measures, spelled out -->
    <div class="divide-y divide-background-primary-active overflow-hidden rounded-2xl bg-foreground-full">
      <div
        v-for="(segment, index) in segments"
        :key="segment.label"
        class="flex cursor-default items-center gap-2.5 px-3 py-2.5 transition-opacity duration-150"
        :class="segment.dimmed && 'mei-chart-dimmed'"
        @mouseenter="setHovered(index)"
        @mouseleave="setHovered(null)"
      >
        <span class="size-3 shrink-0 rounded" :style="{ background: segment.color }" aria-hidden="true" />
        <span class="min-w-0 flex-1 truncate text-body-medium text-foreground-icon-secondary">
          {{ segment.label }}<template v-if="segment.detail">：{{ segment.detail }}</template>
        </span>
        <span class="shrink-0 text-body-medium text-text-primary tabular-nums">{{ segment.score }}/{{ segment.max }}</span>
      </div>
    </div>
  </MeiChartCardShell>
</template>
