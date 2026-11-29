<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's ComposerStatusTab and
 * status bar.
 *
 * The small ring that says how much of the context window is used — the
 * header's gauge in the composer panel and in the status bar. A number of
 * percent; the ring fills with it and the label reads "57%".
 *
 *   <MeiContextRing :value="57" />
 *   <MeiContextRing :value="context" :label="false" />
 */
export interface ContextRingProps {
  /** Percent of the window used, 0–100. */
  value: number;
  /** The percent text next to the ring. Default shown. */
  label?: boolean;
  /** The whole thing as a filled pill, as in the status bar. */
  pill?: boolean;
  /** Accessible name. Default "上下文用量：N%". */
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useFormat } from '@/foundations/format';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiContextRing' });

const props = withDefaults(defineProps<ContextRingProps>(), {
  label: true,
  pill: false,
  ariaLabel: undefined,
});
const format = useFormat();

const RADIUS = 5.5;
const LENGTH = 2 * Math.PI * RADIUS;
const percent = computed(() => Math.max(0, Math.min(100, Math.round(props.value))));
/** Over nine tenths full the ring turns rose: the window is nearly spent. */
const tone = computed(() => (percent.value >= 90 ? 'text-rose-500' : 'text-accent-500'));
const name = computed(() => props.ariaLabel ?? `上下文用量：${format.percent(percent.value)}`);
</script>

<template>
  <span
    role="img"
    :aria-label="name"
    :class="
      cx(
        'inline-flex shrink-0 items-center gap-1',
        // The ring is 16px wide like the icons it sits beside; the label keeps its own height
        props.pill && 'rounded-full bg-background-primary-active py-1 pr-2 pl-1.5',
      )
    "
  >
    <svg class="size-4 shrink-0" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" :r="RADIUS" class="text-foreground-icon-quaternary" stroke="currentColor" stroke-width="2" />
      <circle
        cx="8"
        cy="8"
        :r="RADIUS"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        :stroke-dasharray="`${(LENGTH * percent) / 100} ${LENGTH}`"
        :class="cx(tone, 'origin-center -rotate-90 transition-[stroke-dasharray] duration-500')"
      />
    </svg>
    <span v-if="props.label" class="whitespace-nowrap text-[13px]/[18px] font-medium text-foreground-icon-secondary tabular-nums">{{ format.percent(percent) }}</span>
  </span>
</template>
