<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The period stepper of a chart card's header: the period's name with a step
 * either way. `md` is the 36px one a dashboard card uses; `sm` the 32px one
 * of a denser card.
 *
 * Internal: MeiChartCardShell draws it for `control="stepper"`; a card with
 * periods of its own — a month at a time — puts one in the shell's `control`
 * slot.
 *
 *   <MeiChartStepper :label="monthLabel" :at-end="isThisMonth" @previous="month -= 1" @next="month += 1" />
 */
import { RiArrowLeftSLine, RiArrowRightSLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';

export interface ChartStepperProps {
  label?: string;
  /** Nothing before this period. */
  atStart?: boolean;
  /** Nothing after this period. */
  atEnd?: boolean;
  /** Default `md`. */
  size?: 'sm' | 'md';
  previousLabel?: string;
  nextLabel?: string;
}
</script>

<script setup lang="ts">
defineOptions({ name: 'MeiChartStepper' });

const props = withDefaults(defineProps<ChartStepperProps>(), {
  label: undefined,
  atStart: false,
  atEnd: false,
  size: 'md',
  previousLabel: undefined,
  nextLabel: undefined,
});
const emit = defineEmits<{
  previous: [];
  next: [];
}>();
</script>

<template>
  <div
    role="group"
    :class="
      cx(
        'flex shrink-0 items-center border border-border-button-default bg-foreground-full shadow-[0_1px_2px_rgba(0,0,0,0.05)]',
        props.size === 'sm' ? 'h-8 gap-1 rounded-[10px] p-1' : 'h-9 overflow-hidden rounded-xl',
      )
    "
  >
    <button
      type="button"
      :class="
        cx(
          'shrink-0 cursor-pointer text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent',
          props.size === 'sm' ? 'flex size-4 items-center justify-center' : 'flex size-8 items-center justify-center',
        )
      "
      :aria-label="props.previousLabel ?? '上一个周期'"
      :disabled="props.atStart"
      @click="emit('previous')"
    >
      <RiArrowLeftSLine class="size-4" aria-hidden="true" />
    </button>
    <span :class="cx('text-center text-body-medium whitespace-nowrap text-text-primary tabular-nums', props.size === 'sm' ? 'min-w-[100px] flex-1' : 'min-w-[88px]')">{{ props.label }}</span>
    <button
      type="button"
      :class="
        cx(
          'shrink-0 cursor-pointer text-foreground-icon-secondary outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent',
          props.size === 'sm' ? 'flex size-4 items-center justify-center' : 'flex size-8 items-center justify-center',
        )
      "
      :aria-label="props.nextLabel ?? '下一个周期'"
      :disabled="props.atEnd"
      @click="emit('next')"
    >
      <RiArrowRightSLine class="size-4" aria-hidden="true" />
    </button>
  </div>
</template>
