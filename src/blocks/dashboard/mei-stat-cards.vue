<script lang="ts">
/**
 * Ported from BoardUI 'components/application/dashboard/stat-cards.tsx' (MIT).
 * Figma source: Board UI → dashboard 1 → Frame 20 (node 3731:3160) for the
 * plain cards; the footer variant follows the same inner-tile recipe as the
 * recent hires card.
 *
 * KPI stat cards in two looks:
 *
 *   plain   icon tile, label, value, delta chip — the compact dashboard row
 *   footer  tinted gradient icon tile beside the label (plus an optional
 *           info tooltip), a display-size value, and a white footer band
 *           carrying the comparison caption and a delta pill
 *
 *   <MeiStatCards />
 *   <MeiStatCards variant="footer" />
 *   <MeiStatCards variant="footer" :stats="stats" :columns="2" :count="2" />
 */
import { formatCurrency, formatNumber, formatPercentage } from '@/foundations/format';
import type { IconComponent } from '@/icons';
import {
  RiArrowDownCircleFill,
  RiArrowUpCircleFill,
  RiBox3Line,
  RiChatSmile2Line,
  RiCoinsFill,
  RiGroupFill,
  RiGroupLine,
  RiIndeterminateCircleFill,
  RiRefund2Fill,
  RiShoppingBasket2Fill,
  RiShoppingBasketLine,
} from '@/icons/generated/index';

export type StatCardsVariant = 'plain' | 'footer';

/** Tint of the footer variant's gradient icon tile. */
export type StatTone = 'blue' | 'orange' | 'purple' | 'pink' | 'sky' | 'emerald';

export type Stat = {
  icon: IconComponent;
  label: string;
  value: string;
  delta: string;
  deltaColor: 'lime' | 'rose' | 'neutral';
  /** Footer variant: icon tile tint (defaults to blue). */
  tone?: StatTone;
  /** Footer variant: comparison caption in the band ("较上月"). */
  caption?: string;
  /** Footer variant: shows an info glyph with this text on hover. */
  hint?: string;
};

export interface StatCardsProps {
  variant?: StatCardsVariant;
  /** KPI cards to render; defaults to demo metrics matching the variant. */
  stats?: Stat[];
  /** How many KPI cards to render (from the start of the list). */
  count?: number;
  /** Columns at the widest breakpoint - 2 keeps the grid two-up for
   *  narrower hosts (docs previews, split layouts), 1 pins a single
   *  column at every width. */
  columns?: 1 | 2 | 4;
}

const DEFAULT_STATS: Stat[] = [
  { icon: RiGroupLine, label: '客户数', value: formatNumber(14592), delta: `+${formatPercentage(5.3)}`, deltaColor: 'lime' },
  { icon: RiBox3Line, label: '销量', value: formatNumber(385), delta: `-${formatPercentage(2.1)}`, deltaColor: 'rose' },
  { icon: RiShoppingBasketLine, label: '订单数', value: formatNumber(1394), delta: formatPercentage(0), deltaColor: 'neutral' },
  { icon: RiChatSmile2Line, label: '客服工单', value: formatNumber(708), delta: `+${formatPercentage(12.8)}`, deltaColor: 'lime' },
];

const DEFAULT_FOOTER_STATS: Stat[] = [
  {
    icon: RiCoinsFill,
    label: '总收入',
    value: formatCurrency(152313.92),
    delta: formatPercentage(16),
    deltaColor: 'lime',
    tone: 'blue',
    hint: '本月各渠道的毛收入，未扣除退款。变化幅度与上月同期对比。',
  },
  {
    icon: RiShoppingBasket2Fill,
    label: '总订单数',
    value: formatNumber(25162),
    delta: formatPercentage(20),
    deltaColor: 'lime',
    tone: 'orange',
    hint: '本月完成的结账，含重复购买。变化幅度与上月同期对比。',
  },
  {
    icon: RiGroupFill,
    label: '新增客户',
    value: formatNumber(3847),
    delta: formatPercentage(8.1),
    deltaColor: 'lime',
    tone: 'purple',
    hint: '本月首次购买的客户。变化幅度与上月同期对比。',
  },
  {
    icon: RiRefund2Fill,
    label: '退款',
    value: formatCurrency(4209.44),
    delta: formatPercentage(2.4),
    deltaColor: 'rose',
    tone: 'pink',
    hint: '本月退款订单的金额。这里下降是好事，所以退款上升时变化显示为红色。',
  },
];

/** Gradient stops for the footer variant's icon tile, keyed by tone. */
const TILE_TONES: Record<StatTone, string> = {
  blue: 'from-blue-500 to-blue-600',
  orange: 'from-orange-400 to-orange-500',
  purple: 'from-purple-500 to-purple-600',
  pink: 'from-pink-500 to-pink-600',
  sky: 'from-sky-400 to-sky-500',
  emerald: 'from-emerald-500 to-emerald-600',
};

const DELTA_STYLES: Record<Stat['deltaColor'], { icon: IconComponent; className: string; pill: string }> = {
  lime: { icon: RiArrowUpCircleFill, className: 'text-status-lime-text', pill: 'bg-status-lime-background' },
  rose: { icon: RiArrowDownCircleFill, className: 'text-status-rose-text', pill: 'bg-status-rose-background' },
  neutral: { icon: RiIndeterminateCircleFill, className: 'text-text-secondary', pill: 'bg-background-secondary-default' },
};
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import { cx } from '@/utils/cx';
import MeiStatHint from './mei-stat-hint.vue';

defineOptions({ name: 'MeiStatCards', inheritAttrs: false });

const props = withDefaults(defineProps<StatCardsProps>(), { variant: 'plain', stats: undefined, count: undefined, columns: 4 });
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const items = computed(() => props.stats ?? (props.variant === 'footer' ? DEFAULT_FOOTER_STATS : DEFAULT_STATS));
const visible = computed(() => items.value.slice(0, props.count ?? items.value.length));
const deltaStyle = (stat: Stat) => DELTA_STYLES[stat.deltaColor];
const tileTone = (stat: Stat) => TILE_TONES[stat.tone ?? 'blue'];

const classes = computed(() =>
  cx(
    'grid w-full gap-4',
    // The footer cards carry a display-size value, so they go one per
    // row on phones where the plain cards still fit two up.
    props.columns === 1 ? 'grid-cols-1' : props.variant === 'footer' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2',
    props.columns === 4 && (props.variant === 'footer' ? 'xl:grid-cols-4' : 'lg:grid-cols-4'),
    attrs.class as string | undefined,
  ),
);
</script>

<template>
  <div v-bind="restAttrs" :class="classes">
    <!-- footer: icon tile + label, display value, footer band -->
    <template v-if="props.variant === 'footer'">
      <section v-for="stat in visible" :key="stat.label" class="flex min-w-0 flex-col rounded-2xl bg-background-secondary-default p-2">
        <!-- Icon tile + optional info glyph, both hanging from the same top inset -->
        <div class="flex w-full items-start justify-between gap-2.5 p-2">
          <span :class="cx('flex size-10 shrink-0 items-center justify-center rounded-2lg bg-linear-to-b', tileTone(stat))">
            <component :is="stat.icon" class="size-5 shrink-0 text-white" aria-hidden="true" />
          </span>
          <MeiStatHint v-if="stat.hint" :label="stat.label" :hint="stat.hint" />
        </div>

        <!-- Label sits directly over the number, as on the plain cards -->
        <div class="flex flex-col gap-0.5 px-2 pt-2.5 pb-3.5">
          <p class="truncate text-body-medium text-text-secondary">{{ stat.label }}</p>
          <p class="text-display-4-medium whitespace-nowrap text-text-primary tabular-nums">{{ stat.value }}</p>
        </div>

        <!-- Footer band: comparison caption + delta pill on an inner tile -->
        <div class="mt-auto flex w-full items-center justify-between gap-2 rounded-2lg bg-background-inner-default py-1.5 pe-1.5 ps-2.5 shadow-card">
          <p class="truncate text-body-regular text-text-secondary">{{ stat.caption ?? '较上月' }}</p>
          <!-- Tinted pill with a direction glyph, in the lime and rose the chart cards use -->
          <span :class="cx('flex shrink-0 items-center gap-1 rounded-full py-0.5 pe-2 ps-1', deltaStyle(stat).pill)">
            <component :is="deltaStyle(stat).icon" :class="cx('size-4 shrink-0', deltaStyle(stat).className)" aria-hidden="true" />
            <span :class="cx('text-body-medium whitespace-nowrap tabular-nums', deltaStyle(stat).className)">{{ stat.delta }}</span>
          </span>
        </div>
      </section>
    </template>

    <!-- plain: icon tile, label, value, delta chip -->
    <template v-else>
      <section v-for="stat in visible" :key="stat.label" class="flex h-[132px] min-w-0 flex-col items-start justify-between rounded-2xl bg-background-secondary-default p-4">
        <span class="flex items-center rounded-md bg-stat-card-icon-background p-1.5">
          <component :is="stat.icon" class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
        </span>
        <div class="flex w-full flex-col gap-0.5">
          <p class="w-full text-body-medium text-text-secondary">{{ stat.label }}</p>
          <div class="flex w-full flex-wrap items-center gap-2">
            <p class="text-title-1-medium whitespace-nowrap text-text-primary">{{ stat.value }}</p>
            <MeiChip variant="bold" :color="stat.deltaColor">{{ stat.delta }}</MeiChip>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
