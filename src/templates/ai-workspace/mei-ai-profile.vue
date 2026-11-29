<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's AI Profile.
 *
 * A profile of AI work, the way a code host shows a contributions profile, in
 * a column down the middle of the screen: the cover and the identity with
 * share / edit, what the year adds up to over four figures, the activity grid
 * (a cell a day, a week or a month), a month of agent runs a day — idle days
 * stay as grey stubs and the stepper walks back through the months — and the
 * trend of tokens used. Responsive: the navigation goes into a drawer on a
 * phone.
 *
 *   <MeiAiProfile :profile="profile" :contributions="{ value: 3940, delta: 0.148 }" :stats="stats" @share="share" @edit="edit" />
 *
 * The navigation rows come from the caller, so each host decides where
 * "首页" or "AI 聊天" leads; the shell marks `profile`.
 */
import { formatDate, formatMonth, formatNumber } from '@/foundations/format';
import type { DashboardNavItem } from '@/blocks/dashboard/mei-dashboard-sidebar.vue';
import type { ContributionsRange } from '@/charts/matrix/mei-contributions-card.vue';
import type { LineChartPoint } from '@/charts/series/mei-line-chart-card.vue';
import type { TrackedBarsRange } from '@/charts/series/mei-tracked-bars-card.vue';
import type { PageHeaderCrumb } from '@/templates/app-shell/mei-page-header.vue';

export interface AiProfileIdentity {
  name: string;
  handle: string;
  /** The mark after the handle: "专业版". Left out, there is none. */
  plan?: string;
  avatar?: string;
  /** The cover's picture; omit it for the built-in gradient. */
  cover?: string;
}

/** One of the figures under the headline. */
export interface AiProfileStat {
  /** Already written out: "7 小时 42 分钟". */
  value: string;
  label: string;
}

/** What the year adds up to. */
export interface AiProfileContributions {
  label?: string;
  /** A number, so it rolls up when the screen opens. */
  value: number;
  /** A fraction: 0.148 reads "+14.8%". */
  delta?: number;
  format?: (value: number) => string;
}

export interface AiProfileProps {
  navItems?: DashboardNavItem[];
  profile?: AiProfileIdentity;
  contributions?: AiProfileContributions;
  stats?: AiProfileStat[];
  /** The activity grid's periods; the first is the one shown first. */
  activity?: ContributionsRange[];
  /** The activity grid's accent. Default the palette's purple. */
  activityColor?: string;
  /** Runs a day, a range a month; the last range is the current month. */
  months?: TrackedBarsRange[];
  trend?: LineChartPoint[];
  /** The resting figure of the token card. Default the trend's total. */
  tokens?: number;
  tokensDelta?: number;
  ariaLabel?: string;
}

export const AI_PROFILE: AiProfileIdentity = {
  name: '林晚晴',
  handle: '@wanqing',
  plan: '专业版',
};

export const AI_PROFILE_CONTRIBUTIONS: AiProfileContributions = {
  label: '今年的贡献',
  value: 3940,
  delta: 0.148,
  format: (value: number) => formatNumber(value),
};

export const AI_PROFILE_STATS: AiProfileStat[] = [
  { value: '54亿', label: 'Token 用量' },
  { value: '2.96亿', label: '峰值 Token' },
  { value: '7 小时 42 分钟', label: '最长任务' },
  { value: '41 天', label: '最长连续活跃' },
];

/* A fixed wave a seed, so the demo looks the same every time */
const wave = (seed: number) => Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
const startOf = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const dayLabel = (date: Date) => formatDate(date, { style: 'month-day' });

/** Three periods for the activity grid: a year of days, the same year in weeks, in months. */
export function aiProfileActivity(today: Date = new Date()): ContributionsRange[] {
  const day = startOf(today);
  const days = 371;
  const daily = Array.from({ length: days }, (_, index) => {
    const date = new Date(day.getFullYear(), day.getMonth(), day.getDate() - (days - 1 - index));
    const weekend = date.getDay() === 0 || date.getDay() === 6 ? 0.3 : 1;
    const season = 0.6 + 0.4 * Math.sin((index / days) * Math.PI * 2);
    return Math.round(weekend * season * wave(index + 61) * 16);
  });
  const weeks = Array.from({ length: 53 }, (_, index) => daily.slice(index * 7, index * 7 + 7).reduce((sum, value) => sum + value, 0));
  const firstMonth = new Date(day.getFullYear(), day.getMonth() - 12, 1);
  const months = Array.from({ length: 13 }, (_, index) => {
    const start = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + index, 1);
    const end = new Date(firstMonth.getFullYear(), firstMonth.getMonth() + index + 1, 1);
    return daily.filter((_, position) => {
      const date = new Date(day.getFullYear(), day.getMonth(), day.getDate() - (days - 1 - position));
      return date >= start && date < end;
    }).reduce((sum, value) => sum + value, 0);
  });
  return [
    { id: 'day', label: '每天', unit: 'day', data: daily, start: new Date(day.getFullYear(), day.getMonth(), day.getDate() - (days - 1)) },
    { id: 'week', label: '每周', unit: 'week', data: weeks, start: new Date(day.getFullYear(), day.getMonth(), day.getDate() - 52 * 7) },
    { id: 'month', label: '每月', unit: 'month', data: months, start: firstMonth },
  ];
}

/**
 * Twelve months of agents a day — how many worked each day — ending with the current one (up
 * to today). Sundays are idle. A month's headline is how many agents worked in it at all; no
 * day shows more than that.
 */
export function aiProfileMonths(today: Date = new Date()): TrackedBarsRange[] {
  const day = startOf(today);
  return Array.from({ length: 12 }, (_, position) => {
    const back = 11 - position;
    const first = new Date(day.getFullYear(), day.getMonth() - back, 1);
    const seed = (first.getFullYear() * 12 + first.getMonth()) * 31;
    const count = back === 0 ? day.getDate() : new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const agents = 18 + Math.round(wave(seed + 900) * 14);
    const data = Array.from({ length: count }, (_, index) => {
      const date = new Date(first.getFullYear(), first.getMonth(), index + 1);
      const idle = date.getDay() === 0 || wave(seed + index) < 0.14;
      return { label: dayLabel(date), value: idle ? 0 : Math.max(2, Math.min(agents, Math.round(3 + wave(seed + index + 500) * (agents - 3)))) };
    });
    return {
      id: `${first.getFullYear()}-${first.getMonth()}`,
      label: formatMonth(first.getMonth() + 1),
      data,
      headline: agents,
      delta: Math.round((wave(seed + 1300) - 0.45) * 40) / 100,
    };
  });
}

/** The last thirty days of tokens used, a day at a time. */
export function aiProfileTrend(today: Date = new Date()): LineChartPoint[] {
  const day = startOf(today);
  return Array.from({ length: 30 }, (_, index) => {
    const date = new Date(day.getFullYear(), day.getMonth(), day.getDate() - (29 - index));
    const weekend = date.getDay() === 0 || date.getDay() === 6 ? 0.45 : 1;
    return { label: dayLabel(date), value: Math.round(weekend * (9 + wave(index + 240) * 24) * 1e6) };
  });
}

export const AI_PROFILE_ACTIVITY: ContributionsRange[] = aiProfileActivity();
export const AI_PROFILE_MONTHS: TrackedBarsRange[] = aiProfileMonths();
export const AI_PROFILE_TREND: LineChartPoint[] = aiProfileTrend();
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiChip from '@/base/badges/mei-chip.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import { describeFraction } from '@/charts/shared/chart-card-types';
import MeiContributionsCard from '@/charts/matrix/mei-contributions-card.vue';
import MeiEarningsChartCard from '@/charts/series/mei-earnings-chart-card.vue';
import MeiLineChartCard from '@/charts/series/mei-line-chart-card.vue';
import { RiEditLine, RiShareForwardLine } from '@/icons/generated/index';
import { useCountUp } from '@/hooks/use-count-up';
import MeiAppShell from '@/templates/app-shell/mei-app-shell.vue';

defineOptions({ name: 'MeiAiProfile' });

const props = withDefaults(defineProps<AiProfileProps>(), {
  navItems: () => [],
  profile: () => AI_PROFILE,
  contributions: () => AI_PROFILE_CONTRIBUTIONS,
  stats: () => AI_PROFILE_STATS,
  activity: () => aiProfileActivity(),
  activityColor: undefined,
  months: () => aiProfileMonths(),
  trend: () => aiProfileTrend(),
  tokens: undefined,
  tokensDelta: 0.094,
  ariaLabel: undefined,
});
const emit = defineEmits<{
  share: [];
  edit: [];
  /** A crumb with an `href` was pressed. */
  navigate: [crumb: PageHeaderCrumb];
}>();

/* The year's figure rolls up when the screen opens */
const rolled = useCountUp(() => Math.round(props.contributions.value));
const figure = computed(() => (props.contributions.format ?? String)(rolled.value));
const chip = computed(() => (props.contributions.delta === undefined ? undefined : describeFraction(props.contributions.delta)));
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

/* The month on show: the current one until the stepper is used */
const monthId = ref(props.months[props.months.length - 1]?.id ?? '');
const isCurrentMonth = computed(() => monthId.value === props.months[props.months.length - 1]?.id);
const agents = (count: number) => `${count} 个智能体`;
const tokensOf = (value: number) => `${(value / 1e6).toFixed(1)}M Token`;
const tokensTotal = computed(() => props.tokens ?? props.trend.reduce((sum, point) => sum + point.value, 0));
</script>

<template>
  <MeiAppShell :nav-items="props.navItems" selected="profile" :title="props.profile.name" :header="false" :aria-label="props.ariaLabel" @navigate="emit('navigate', $event)">
    <div class="mx-auto flex w-full min-w-0 max-w-[680px] flex-col gap-4">
      <!-- Who they are, and what the year adds up to -->
      <section class="overflow-hidden rounded-3xl border border-border-button-default bg-foreground-full" :aria-label="props.profile.name">
        <div class="h-[165px] overflow-hidden rounded-t-[23px] bg-background-primary-active">
          <img v-if="props.profile.cover" :src="props.profile.cover" alt="" class="size-full object-cover" />
          <div v-else class="size-full bg-[linear-gradient(115deg,var(--mei-color-chart-5),var(--mei-color-chart-1)_45%,var(--mei-color-chart-8))]" aria-hidden="true" />
        </div>

        <div class="flex flex-col gap-[15px] px-4 pb-4">
          <div class="-mt-[41px] flex items-end justify-between gap-4">
            <MeiAvatar
              :src="props.profile.avatar"
              :initials="initialsOf(props.profile.name)"
              :alt="props.profile.name"
              class="size-20 bg-background-primary-active text-[30px] leading-[42.5px] font-medium text-foreground-icon-secondary"
            />
            <div class="flex items-center gap-2.5 pb-[2px]">
              <MeiButton variant="secondary" size="small" :leading-icon="RiShareForwardLine" @click="emit('share')">分享</MeiButton>
              <MeiButton variant="secondary" size="small" :leading-icon="RiEditLine" @click="emit('edit')">编辑</MeiButton>
            </div>
          </div>

          <div class="flex min-w-0 flex-col gap-1">
            <p class="truncate text-title-2-medium text-text-primary">{{ props.profile.name }}</p>
            <div class="flex min-w-0 items-center gap-1.5">
              <p class="truncate text-headline-medium text-foreground-icon-secondary">{{ props.profile.handle }}</p>
              <span v-if="props.profile.plan" class="rounded bg-background-primary-active px-1 py-px text-caption-1-semibold whitespace-nowrap text-foreground-icon-secondary">{{ props.profile.plan }}</span>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <p v-if="props.contributions.label" class="text-body-medium text-foreground-icon-secondary">{{ props.contributions.label }}</p>
            <div class="flex items-center gap-2">
              <p class="text-title-1-medium text-text-primary tabular-nums">{{ figure }}</p>
              <MeiChip v-if="chip" :color="chip.color">{{ chip.label }}</MeiChip>
            </div>

            <div class="grid grid-cols-2 gap-2 sm:flex">
              <div v-for="stat in props.stats" :key="stat.label" class="flex min-w-0 flex-col rounded-[10px] bg-background-primary-hover px-2.5 py-2.5 sm:flex-1">
                <p class="truncate text-body-medium text-text-primary">{{ stat.value }}</p>
                <p class="truncate text-body-2-medium text-foreground-icon-secondary">{{ stat.label }}</p>
              </div>
            </div>

            <MeiContributionsCard
              embedded
              title="活动"
              :total="false"
              :axis-labels="false"
              :ranges="props.activity"
              default-range="day"
              :color="props.activityColor"
              control="links"
              class="pt-1.5"
            />
          </div>
        </div>
      </section>

      <!-- Runs a day: idle days stay as stubs; the stepper walks back through the months -->
      <MeiEarningsChartCard
        v-model:range="monthId"
        title="智能体"
        :ranges="props.months"
        color="chart-5"
        control="stepper-sm"
        variant="bare"
        axis="ends"
        :end-label="isCurrentMonth ? '今天' : undefined"
        :bar-ratio="0.68"
        :height="206"
        :format="agents"
        aria-label="每天运行的智能体"
      />

      <!-- The trend of tokens used -->
      <MeiLineChartCard
        title="Token 用量"
        shape="sharp"
        color="chart-5"
        :data="props.trend"
        :headline="tokensTotal"
        :delta="props.tokensDelta"
        :format="tokensOf"
        :height="200"
        axis="ends"
        end-label="今天"
        aria-label="每天的 Token 用量"
      />
    </div>
  </MeiAppShell>
</template>
