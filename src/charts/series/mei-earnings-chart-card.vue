<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's EarningsChartCard.
 *
 * "累计收益" for a dashboard: one bar a month, each in a full-height
 * track, a weekly / monthly / yearly switch, a figure in currency and a
 * rolling total; hovering a bar outlines its column and swaps the figure.
 *
 *   <MeiEarningsChartCard :data="[{ label: '1月', value: 2980 }]" :format="(n) => `¥${formatInteger(n)}`" />
 *   <MeiEarningsChartCard :ranges="[{ id: 'm', label: '每月', data: month, delta: 0.148 }]" />
 */
import { MONTHS } from '@/charts/dashboard/chart-math';
import type { ChartRangeControl, ChartCardShellLabels } from '@/charts/shared/mei-chart-card-shell.vue';
import type { ChartColor } from '@/charts/shared/chart-card-types';
import type { TrackedBarsCardProps, TrackedBarsPoint, TrackedBarsRange } from './mei-tracked-bars-card.vue';

export type EarningsChartPoint = TrackedBarsPoint;
export type EarningsChartRange = TrackedBarsRange;
export type EarningsChartCardProps = TrackedBarsCardProps;

/** Three demo periods: a week, a year by month, five years. */
export const EARNINGS_CHART_RANGES: EarningsChartRange[] = [
  {
    id: 'week',
    label: '每周',
    delta: 0.062,
    data: [
      { label: '周一', value: 420 },
      { label: '周二', value: 860 },
      { label: '周三', value: 1240 },
      { label: '周四', value: 760 },
      { label: '周五', value: 1980 },
      { label: '周六', value: 540 },
      { label: '周日', value: 310 },
    ],
  },
  {
    id: 'month',
    label: '每月',
    delta: 0.148,
    data: [2980, 6420, 8760, 6540, 3120, 2140, 3460, 4980, 7120, 4230, 11840, 8660].map((value, index) => ({ label: MONTHS[index]!, value })),
  },
  {
    id: 'year',
    label: '每年',
    delta: 0.231,
    data: [
      { label: '2022', value: 48200 },
      { label: '2023', value: 61400 },
      { label: '2024', value: 58900 },
      { label: '2025', value: 76300 },
      { label: '2026', value: 92100 },
    ],
  },
];

</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { formatCurrency } from '@/foundations/format';
import MeiTrackedBarsCard from './mei-tracked-bars-card.vue';

defineOptions({ name: 'MeiEarningsChartCard' });

const props = withDefaults(defineProps<EarningsChartCardProps>(), {
  data: () => [],
  color: 'chart-2',
  goal: undefined,
  goalLabel: undefined,
  title: undefined,
  headline: undefined,
  delta: undefined,
  caption: undefined,
  format: (value: number) => formatCurrency(value, { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
  range: undefined,
  ranges: undefined,
  defaultRange: 'month',
  control: 'segmented',
  demoRanges: () => EARNINGS_CHART_RANGES,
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
const title = computed(() => props.title ?? '累计收益');
</script>

<template>
  <MeiTrackedBarsCard
    v-bind="{ ...props, ...attrs }"
    :title="title"
    @update:range="emit('update:range', $event)"
    @range-change="emit('rangeChange', $event)"
    @hover="emit('hover', $event)"
  />
</template>
