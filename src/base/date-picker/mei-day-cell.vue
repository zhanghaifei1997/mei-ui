<script lang="ts">
/**
 * Ported from BoardUI `components/base/date-picker/shared.tsx` (`DayCell`, MIT).
 * Internal: one day of a month panel, drawn inside Reka's cell trigger.
 *
 * Cells sit 12px apart (Figma's row/column gap). A selected range still reads
 * as one continuous band because the background bridges that gap by extending
 * half of it (6px) toward each selected neighbor — never past the first/last
 * column of a row, where there's no neighbor to bridge to.
 */
export interface DayCellProps {
  date: DateValue;
  locale: string;
  dayValue: string;
  disabled: boolean;
  selected: boolean;
  today: boolean;
  unavailable: boolean;
  /** Range calendars only. */
  selectionStart?: boolean;
  selectionEnd?: boolean;
  outsideView?: boolean;
  isRange: boolean;
  /** Mark today with a dot under its date (the standalone calendars do). */
  showToday?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { endOfWeek, isSameDay, startOfWeek, type DateValue } from '@internationalized/date';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiDayCell', inheritAttrs: false });

const props = withDefaults(defineProps<DayCellProps>(), { selectionStart: false, selectionEnd: false, outsideView: false, showToday: false });

const isWeekStart = computed(() => isSameDay(props.date, startOfWeek(props.date, props.locale)));
const isWeekEnd = computed(() => isSameDay(props.date, endOfWeek(props.date, props.locale)));

// A plain (non-range) calendar has no selection start/end — those are range-only
// concepts — so the one selected day is its own pill. Without `isRange`, that
// day would fall through to the "middle of a range" backdrop path instead.
const isSingleDay = computed(() => (props.isRange ? props.selectionStart && props.selectionEnd : props.selected));
const isEdge = computed(() => (props.isRange ? props.selectionStart || props.selectionEnd : props.selected));
const extendStart = computed(() => props.isRange && props.selected && !props.selectionStart && !isWeekStart.value);
const extendEnd = computed(() => props.isRange && props.selected && !props.selectionEnd && !isWeekEnd.value);

// Both layers always render (geometry computed regardless of selection) so
// toggling opacity is a plain CSS transition, not a mount/unmount — that keeps
// ~70 cells worth of range changes cheap and reliably animated. border-radius
// rides the same transition as opacity: the rounding classes still flip
// instantly on deselect, but transitioning the property means it eases toward
// square in sync with the fade instead of snapping while the color is visible.
const bandClasses = computed(() =>
  cx(
    'absolute inset-y-0 bg-date-range-background transition-[opacity,border-radius] duration-100 ease-out',
    props.selectionStart ? 'start-1/2' : extendStart.value ? '-start-1.5' : 'start-0',
    props.selectionEnd ? 'end-1/2' : extendEnd.value ? '-end-1.5' : 'end-0',
    !props.selectionStart && isWeekStart.value && 'rounded-s-lg',
    !props.selectionEnd && isWeekEnd.value && 'rounded-e-lg',
    props.selected && !isSingleDay.value ? 'opacity-100' : 'opacity-0',
  ),
);
const cellClasses = computed(() =>
  cx(
    'relative flex size-8 items-center justify-center rounded-lg outline-none',
    !props.selected && 'hover:bg-background-secondary-hover',
    'transition-colors duration-100 ease-out',
    'group-focus-visible/cell:ring-2 group-focus-visible/cell:ring-inset group-focus-visible/cell:ring-border-focus-ring',
  ),
);
const edgeClasses = computed(() =>
  cx(
    'absolute inset-0 bg-date-range-edge-background transition-[opacity,border-radius] duration-100 ease-out',
    isSingleDay.value && 'rounded-lg',
    props.selectionStart && !isSingleDay.value && 'rounded-s-lg',
    props.selectionEnd && !isSingleDay.value && 'rounded-e-lg',
    isEdge.value ? 'opacity-100' : 'opacity-0',
  ),
);
const textClasses = computed(() =>
  cx(
    'relative text-body-medium text-text-primary',
    // Unavailable days can be focused but not picked, so they read as struck out rather than just faded.
    (props.disabled || props.unavailable) && 'text-text-tertiary',
    props.unavailable && 'line-through',
  ),
);
const dotClasses = computed(() =>
  cx('absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full', isEdge.value ? 'bg-text-primary' : 'bg-accent-500'),
);
</script>

<template>
  <div v-if="props.outsideView" class="size-8" />
  <template v-else>
    <span aria-hidden="true" :class="bandClasses" />
    <div :class="cellClasses">
      <span aria-hidden="true" :class="edgeClasses" />
      <span :class="textClasses">{{ props.dayValue }}</span>
      <!-- Opt-in (the standalone calendars): a dot under today's date. -->
      <span v-if="props.showToday && props.today" aria-hidden="true" :class="dotClasses" />
    </div>
  </template>
</template>
