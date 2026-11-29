<script lang="ts">
/**
 * Ported from BoardUI `components/application/medical/important-alerts-card.tsx` (MIT).
 *
 * Figma source: Board UI → medical profile dashboard → Frame 126 (node
 * 3950:5936). Alert feed: tinted icon circle, title + description, and a
 * soft date pill absolutely pinned to the row's top-right corner.
 *
 * The feed runs flush to the card's bottom edge and clips there (the card
 * keeps its 10px inset on the other three sides only) — per Figma, where
 * the third alert row is visibly cut off by the card bounds. The scroll
 * content itself ends with a 10px pad so the last alert doesn't sit hard
 * against that edge once you reach the bottom, and a card-colored gradient
 * fades in over the top edge while scrolled so rows dissolve out instead
 * of being sharply cut by the header.
 *
 * The week pill steps through earlier weeks and back, up to the current one.
 * Each week has its own alerts (seeded, so stable across renders), dated
 * inside that week, and its own count, which counts up like the Steps
 * card's total. Switching, the shown alerts slide 12px toward the week being
 * left and fade out, then the new week's alerts slide in from the other side,
 * 50ms apart, sharpening from a 2px blur; the feed returns to its top.
 * Reduced motion keeps the fades only.
 *
 *   <MeiImportantAlertsCard />
 *   <MeiImportantAlertsCard title="Alertas importantes" :kinds="myAlertKinds" />
 */
import type { IconComponent } from '@/icons/create-icon';
import {
  RiAsterisk,
  RiCalendarCheckFill,
  RiCapsuleFill,
  RiDropFill,
  RiHeartPulseFill,
  RiLungsFill,
  RiMedicineBottleFill,
  RiMoonClearFill,
  RiPulseFill,
  RiSyringeFill,
  RiTempHotFill,
  RiTestTubeFill,
  RiWalkFill,
} from '@/icons/generated/index';
import { hash, MONTHS, weekLabel, weekStart } from './medical-data';

export type MedicalAlertKind = { icon: IconComponent; iconBg: string; title: string; description: string };
export type MedicalAlert = MedicalAlertKind & { date: string };

/** The feed's six alerts first (the current week shows them in this order), then the rest of the pool. */
export const MEDICAL_ALERT_KINDS: MedicalAlertKind[] = [
  {
    icon: RiHeartPulseFill,
    iconBg: 'bg-rose-600',
    title: '心率偏高',
    description: '上午 8:59 起的 10 分钟里，你在看似静止的状态下心率超过了 120。',
  },
  {
    icon: RiAsterisk,
    iconBg: 'bg-amber-400',
    title: '医疗急救信息',
    description: '你的紧急联系人和过敏信息已更新。',
  },
  {
    icon: RiTestTubeFill,
    iconBg: 'bg-emerald-500',
    title: '化验结果已出',
    description: '陈景明医生开具的最新血液检查结果已出：胆固醇和血糖都在正常范围内。',
  },
  {
    icon: RiCapsuleFill,
    iconBg: 'bg-blue-400',
    title: '用药提醒',
    description: '你错过了上午 9:00 的美托洛尔。如离下次服药还早，请尽快补服。',
  },
  {
    icon: RiMoonClearFill,
    iconBg: 'bg-purple-400',
    title: '睡眠不规律',
    description: '最近 7 晚里有 3 晚的入睡时间偏移超过 2 小时，可能影响你的睡眠评分。',
  },
  {
    icon: RiLungsFill,
    iconBg: 'bg-teal-400',
    title: '血氧偏低',
    description: '睡眠中你的血氧有一小段时间降到了 93%。',
  },
  {
    icon: RiPulseFill,
    iconBg: 'bg-red-500',
    title: '血压偏高',
    description: '有两次读数高于 140/90 mmHg。请在静息状态下再测一次，并把结果告诉你的医生。',
  },
  {
    icon: RiWalkFill,
    iconBg: 'bg-orange-500',
    title: '活动量偏低',
    description: '最近 7 天里有 4 天的步数不到 3,000 步，远低于你的每日目标。',
  },
  {
    icon: RiCalendarCheckFill,
    iconBg: 'bg-indigo-500',
    title: '即将到来的预约',
    description: '上午 10:30 与陈景明医生的年度体检，请带上最新的化验结果。',
  },
  {
    icon: RiSyringeFill,
    iconBg: 'bg-sky-500',
    title: '疫苗待接种',
    description: '你的破伤风加强针本月到期，请到诊所或附近的药店预约。',
  },
  {
    icon: RiDropFill,
    iconBg: 'bg-cyan-500',
    title: '饮水量不足',
    description: '大多数日子里你的饮水记录不到 1.2 升，建议每天 2 升左右。',
  },
  {
    icon: RiTempHotFill,
    iconBg: 'bg-orange-400',
    title: '体温偏高',
    description: '连续两晚，你的皮肤温度比基线高 0.8°C。',
  },
  {
    icon: RiMedicineBottleFill,
    iconBg: 'bg-lime-500',
    title: '续配的药已备好',
    description: '你的美托洛尔处方已配好，可以到药店取药。',
  },
];

/** `7月4日`：the feed's date pill format. */
function alertDate(date: Date) {
  return `${MONTHS[date.getMonth()]}${date.getDate()}日`;
}

/**
 * The current week keeps the Figma feed (six alerts, 12 logged); earlier
 * weeks draw three to six alerts from the pool, newest first, and log a few
 * more than they list, as the full history would.
 */
export function weekAlerts(offset: number, kinds: MedicalAlertKind[] = MEDICAL_ALERT_KINDS): { alerts: MedicalAlert[]; count: number } {
  const start = weekStart(offset);
  const day = (index: number) => {
    const date = new Date(start);
    date.setDate(date.getDate() + index);
    return alertDate(date);
  };
  if (offset === 0) {
    const days = [5, 4, 4, 3, 1, 0];
    return { alerts: kinds.slice(0, 6).map((kind, i) => ({ ...kind, date: day(days[i]!) })), count: 12 };
  }
  const seed = offset * 97;
  const size = 3 + Math.floor(hash(seed) * 4);
  const picked = kinds
    .map((kind, i) => ({ kind, rank: hash(seed + i + 1) }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, size)
    .map(({ kind }) => kind);
  const days = picked.map((_, i) => Math.floor(hash(seed + 50 + i) * 7)).sort((a, b) => b - a);
  return {
    alerts: picked.map((kind, i) => ({ ...kind, date: day(days[i]!) })),
    count: size + Math.floor(hash(seed + 99) * 9),
  };
}

/** How long the outgoing alerts take to leave before the new week's arrive. */
const LEAVE_MS = 150;

export interface ImportantAlertsCardProps {
  /** The card's title. Default "Important alerts". */
  title?: string;
  /** The pool alerts are drawn from. Default the thirteen above. */
  kinds?: MedicalAlertKind[];
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs, watch } from 'vue';
import { useCountUp } from '@/hooks/use-count-up';
import { useDirection } from '@/foundations/direction/direction';
import { cx } from '@/utils/cx';
import MeiWeekRangePill from './mei-week-range-pill.vue';

defineOptions({ name: 'MeiImportantAlertsCard', inheritAttrs: false });

const props = withDefaults(defineProps<ImportantAlertsCardProps>(), { title: '重要提醒', kinds: () => MEDICAL_ALERT_KINDS });
const attrs = useAttrs();
const direction = useDirection();

const scrolled = ref(false);
// `week` follows the pill at once; `shown` is the week whose alerts are on
// screen, which trails it by the leave. `step` is the last move: -1 back, 1 forward.
const week = ref(0);
const shown = ref(0);
const step = ref(-1);
const feedRef = ref<HTMLElement | null>(null);
const leaving = computed(() => week.value !== shown.value);

watch(
  [week, shown],
  ([to, on], _, onCleanup) => {
    if (to === on) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = setTimeout(() => {
      shown.value = week.value;
      feedRef.value?.scrollTo({ top: 0 });
      scrolled.value = false;
    }, reduce ? 0 : LEAVE_MS);
    onCleanup(() => clearTimeout(timer));
  },
);

const current = computed(() => weekAlerts(shown.value, props.kinds));
const weekCount = computed(() => weekAlerts(week.value, props.kinds).count);
const display = useCountUp(() => weekCount.value);

// Back in time, alerts leave toward the end side and arrive from the start
// side (forward, the reverse), mirrored in RTL, like the pill's chevrons.
const towardEnd = computed(() => (step.value < 0 ? 1 : -1) * (direction.value === 'rtl' ? -1 : 1));
const shift = computed(() => ({ '--mei-alert-in': `${-12 * towardEnd.value}px`, '--mei-alert-out': `${12 * towardEnd.value}px` }));

const goTo = (next: number) => {
  step.value = next < week.value ? -1 : 1;
  week.value = next;
};
const onScroll = (event: Event) => {
  scrolled.value = (event.currentTarget as HTMLElement).scrollTop > 0;
};
const weekWord = computed(() => (week.value === 0 ? '本周' : week.value === -1 ? '上周' : `${-week.value} 周前`));
</script>

<template>
  <section
    v-bind="attrs"
    :class="
      cx(
        // The 1px border matches the card's own bg — invisible as a line,
        // but content clips at the padding box (inside the border), so the
        // white alert rows stop 1px shy of the rounded edge instead of
        // touching it when scrolled to the bottom.
        'flex h-[330px] w-full min-w-0 flex-col gap-4 overflow-hidden rounded-[20px] border border-background-secondary-default bg-background-secondary-default px-2.5 pt-2.5',
        attrs.class as string | undefined,
      )
    "
  >
    <div class="flex w-full items-start justify-between gap-2 px-1.5 pt-1.5">
      <div class="flex min-w-0 flex-1 flex-col gap-0.5" aria-live="polite">
        <p class="text-body-medium text-text-secondary">{{ props.title }}</p>
        <div class="flex items-baseline gap-1">
          <p class="text-title-1-medium whitespace-nowrap text-text-primary tabular-nums">{{ display }}</p>
          <span :key="week === 0 ? 0 : week === -1 ? 1 : 2" class="animate-number-fade text-caption-1-medium whitespace-nowrap text-text-secondary">{{ weekWord }}</span>
        </div>
      </div>
      <MeiWeekRangePill :label="weekLabel(week)" :next-disabled="week >= 0" @prev="goTo(week - 1)" @next="goTo(week + 1)" />
    </div>

    <div class="relative min-h-0 w-full flex-1">
      <div
        ref="feedRef"
        class="flex h-full w-full flex-col gap-2.5 overflow-y-auto overscroll-contain pb-2.5"
        :style="shift"
        @scroll="onScroll"
      >
        <div
          v-for="(alert, index) in current.alerts"
          :key="`${shown}-${alert.title}`"
          :style="{ transitionDelay: leaving ? '0ms' : `${index * 50}ms` }"
          :class="
            cx(
              'relative flex w-full shrink-0 flex-col gap-2 rounded-2lg bg-background-inner-default p-2.5',
              'transition-[opacity,translate,filter] ease-out',
              'starting:opacity-0 motion-safe:starting:translate-x-(--alert-in) motion-safe:starting:blur-[2px]',
              leaving ? 'opacity-0 duration-150 motion-safe:translate-x-(--alert-out) motion-safe:blur-[2px]' : 'duration-300',
            )
          "
        >
          <span :class="cx('flex size-8 shrink-0 items-center justify-center rounded-full', alert.iconBg)">
            <component :is="alert.icon" class="size-[18px] text-white" aria-hidden="true" />
          </span>
          <div class="flex flex-col gap-0.5">
            <p class="text-body-medium whitespace-nowrap text-text-primary">{{ alert.title }}</p>
            <p class="text-body-2-regular text-text-secondary">{{ alert.description }}</p>
          </div>
          <span class="absolute top-2.5 end-2.5 rounded-md bg-background-secondary-default px-1.5 py-px text-body-medium whitespace-nowrap text-text-secondary">
            {{ alert.date }}
          </span>
        </div>
      </div>
      <!-- Top fade — card-colored gradient that eases in once the feed is
           scrolled, so rows dissolve under the header instead of cutting. -->
      <div
        aria-hidden="true"
        :class="
          cx(
            'pointer-events-none absolute inset-x-0 top-0 h-10 bg-linear-to-b from-background-secondary-default to-transparent',
            'transition-opacity duration-200 ease-out',
            scrolled ? 'opacity-100' : 'opacity-0',
          )
        "
      />
    </div>
  </section>
</template>
