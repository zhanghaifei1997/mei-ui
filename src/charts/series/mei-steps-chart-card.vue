<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's StepsCard.
 *
 * A week of steps for a health dashboard: one bar a day in a full-height
 * track, a stepper that moves a week at a time, the week's total beside its
 * caption, a dashed goal to reach; hovering a day outlines its column.
 *
 *   <MeiStepsChartCard :data="[{ label: '周一', value: 8420 }]" :goal="10000" />
 *   <MeiStepsChartCard v-model:range="week" :ranges="weeks" />
 */
import type { TrackedBarsCardProps, TrackedBarsPoint, TrackedBarsRange } from './mei-tracked-bars-card.vue';

export type StepsChartPoint = TrackedBarsPoint;
export type StepsChartRange = TrackedBarsRange;
export type StepsChartCardProps = TrackedBarsCardProps;

const DAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const week = (id: string, label: string, delta: number, values: number[]): StepsChartRange => ({
  id,
  label,
  delta,
  data: values.map((value, index) => ({ label: DAYS[index]!, value })),
});

/** Three demo weeks, the stepper's three stops. */
export const STEPS_CHART_RANGES: StepsChartRange[] = [
  week('0622', '6月22日–6月28日', 0.041, [6120, 7840, 4520, 9360, 5180, 10240, 3480]),
  week('0629', '6月29日–7月5日', 0.086, [8420, 3160, 2980, 7640, 9120, 6480, 3920]),
  week('0706', '7月6日–7月12日', -0.023, [5840, 9210, 6740, 8160, 4230, 10520, 5980]),
];
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import MeiTrackedBarsCard from './mei-tracked-bars-card.vue';

defineOptions({ name: 'MeiStepsChartCard' });

const props = withDefaults(defineProps<StepsChartCardProps>(), {
  data: () => [],
  color: 'chart-1',
  goal: 10000,
  goalLabel: undefined,
  title: undefined,
  headline: undefined,
  delta: undefined,
  caption: undefined,
  format: undefined,
  range: undefined,
  ranges: undefined,
  defaultRange: '0629',
  control: 'stepper',
  demoRanges: () => STEPS_CHART_RANGES,
  ariaLabel: undefined,
  labels: undefined,
});
const attrs = useAttrs();
// Declared so that listeners on this card type-check; forwarded to the bars below
const emit = defineEmits<{
  'update:range': [id: string];
  rangeChange: [id: string];
  hover: [index: number | null];
}>();
const title = computed(() => props.title ?? '步数');
const caption = computed(() => props.caption ?? '总步数');
const goalLabel = computed(() => props.goalLabel ?? '目标');
</script>

<template>
  <MeiTrackedBarsCard
    v-bind="{ ...props, ...attrs }"
    :title="title"
    :caption="caption"
    :goal-label="goalLabel"
    @update:range="emit('update:range', $event)"
    @range-change="emit('rangeChange', $event)"
    @hover="emit('hover', $event)"
  />
</template>
