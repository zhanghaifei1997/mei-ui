<script lang="ts">
/**
 * Ported from BoardUI `components/application/medical/week-range-pill.tsx` (`WeekRangePill`, MIT).
 *
 * Figma source: Board UI → medical profile dashboard → "Month 1" pill (e.g.
 * node 3950:5720 for the "29 Jun - 5 Jul" week variant, node 3950:5897 for
 * the "December" month variant on Most active days) — same 151×32 chrome
 * for both. 151px is a minimum, not a fixed width: a longer label (a wide
 * week, or a translation) grows the pill instead of being clipped.
 *
 * Listen for `@prev` / `@next` to make the chevrons real buttons (the Most
 * active days month switcher); leave them out for the decorative static pill
 * used by the other cards, where Figma shows the same fixed range everywhere.
 *
 *   <MeiWeekRangePill label="29 Jun - 5 Jul" />
 *   <MeiWeekRangePill :label="weekLabel(week)" @prev="week -= 1" @next="week += 1" :next-disabled="week >= 0" />
 */
export interface WeekRangePillProps {
  label: string;
  /** Dims a chevron and stops it at the end of the range (e.g. no weeks after this one). */
  prevDisabled?: boolean;
  nextDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs, watch } from 'vue';
import { ChevronLeft16, ChevronRight16 } from '@/base/date-picker/chevrons16';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiWeekRangePill', inheritAttrs: false });

const props = defineProps<WeekRangePillProps>();
const attrs = useAttrs();

/** The chevrons are buttons only when the host listens for either of them. */
const listeners = computed(() => ({
  prev: attrs.onPrev as (() => void) | undefined,
  next: attrs.onNext as (() => void) | undefined,
}));
const interactive = computed(() => Boolean(listeners.value.prev || listeners.value.next));
const restAttrs = computed(() => {
  const { class: _class, onPrev: _prev, onNext: _next, ...rest } = attrs;
  return rest;
});

/*
 * Rolling-counter label: on change the outgoing value lifts 5px + fades out
 * while the incoming value rises in from 5px below + fades in. Both labels
 * coexist for the ~220ms transition, clipped to the line box so the movement
 * reads like a counter tick rather than a crossfade.
 */
const current = ref(props.label);
const previous = ref<string | null>(null);
watch(
  () => props.label,
  (label) => {
    if (label !== current.value) {
      previous.value = current.value;
      current.value = label;
    }
  },
);
watch(previous, (value, _, onCleanup) => {
  if (value === null) return;
  const timer = setTimeout(() => (previous.value = null), 240);
  onCleanup(() => clearTimeout(timer));
});

/** Rectangular chevron hover, matched 1:1 to the date picker's month-nav
 *  buttons (see `MonthPanel` in date-picker/shared). */
const NAV_BUTTON = cx(
  'flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-text-secondary outline-none',
  'transition-[background-color,opacity] duration-150 ease hover:bg-background-secondary-hover',
  'focus-visible:ring-2 focus-visible:ring-border-focus-ring',
  'disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent',
);
const STATIC_CHEVRON = 'flex size-4 shrink-0 items-center justify-center text-text-secondary';
</script>

<template>
  <div
    v-bind="restAttrs"
    :class="
      cx(
        'flex h-8 min-w-[151px] shrink-0 items-center justify-between gap-1 rounded-2lg border border-border-button-default bg-background-primary-default px-1 py-1 shadow-xs',
        attrs.class as string | undefined,
      )
    "
  >
    <button v-if="interactive" type="button" aria-label="上一周" :disabled="props.prevDisabled" :class="NAV_BUTTON" @click="listeners.prev?.()">
      <ChevronLeft16 />
    </button>
    <span v-else :class="STATIC_CHEVRON" aria-hidden="true"><ChevronLeft16 /></span>

    <!-- The interactive switcher rolls its label like a counter as the month
         changes; static pills just render plain text. -->
    <span v-if="interactive" class="relative flex-1 overflow-hidden text-center text-body-medium whitespace-nowrap text-text-primary">
      <!-- Invisible spacer keeps the line box height/width for the absolutes. -->
      <span class="invisible">{{ current }}</span>
      <span v-if="previous !== null" :key="`out-${previous}`" class="animate-label-out absolute inset-0 flex items-center justify-center">{{ previous }}</span>
      <span :key="`in-${current}`" :class="cx('absolute inset-0 flex items-center justify-center', previous !== null && 'animate-label-in')">{{ current }}</span>
    </span>
    <span v-else class="flex-1 text-center text-body-medium whitespace-nowrap text-text-primary">{{ props.label }}</span>

    <button v-if="interactive" type="button" aria-label="下一周" :disabled="props.nextDisabled" :class="NAV_BUTTON" @click="listeners.next?.()">
      <ChevronRight16 />
    </button>
    <span v-else :class="STATIC_CHEVRON" aria-hidden="true"><ChevronRight16 /></span>
  </div>
</template>
