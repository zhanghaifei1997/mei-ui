<script lang="ts">
/**
 * Ported from BoardUI `components/base/date-picker/date-range-picker.tsx` (MIT).
 * Figma source: Board UI → "Calendar" (node 3871:5738).
 *
 * A dual-month date range picker: trigger button opens a popover with a
 * quick-select sidebar, two adjacent months, and a footer with read-only
 * date chips, an "N days selected" pill, and 取消 / 应用.
 *
 *   <MeiDateRangePicker v-model="range" aria-label="入住日期" />
 *   <MeiDateRangePicker v-model="range" placeholder="选择日期" popover-class-name="font-arabic" />
 *
 * Only the outer two chevrons are wired up (prev on month 1, next on month 2):
 * a dual-month calendar has one navigation state, the two months always stay
 * adjacent. The connecting range background is a per-cell layered background
 * driven by the selection start / end, so any range length or position
 * renders correctly.
 *
 * `v-model` is `{ start, end }` as `CalendarDate`s from @internationalized/date,
 * or `null`.
 */
import type { DateValue } from '@internationalized/date';

export interface DateRangeValue {
  start: DateValue;
  end: DateValue;
}

export interface DateRangePickerProps {
  /** Controlled `{ start, end }` (`v-model`). */
  modelValue?: DateRangeValue | null;
  /** React Aria spelling of the controlled value. */
  value?: DateRangeValue | null;
  defaultValue?: DateRangeValue | null;
  isDisabled?: boolean;
  /** Extra classes for the portalled calendar, such as a locale-specific font. */
  popoverClassName?: string;
  /** Accessible name of the dialog. Default "日期范围". */
  ariaLabel?: string;
  /** Trigger text shown when no range is committed yet. Default "选择日期范围". */
  placeholder?: string;
  /** Anchor the popover to an external element instead of the built-in trigger. */
  trigger?: HTMLElement | null;
  isOpen?: boolean;
  /** Controlled open state (`v-model:open`). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}
</script>

<script setup lang="ts">
import { computed, ref, shallowRef, useAttrs, watch } from 'vue';
import { RangeCalendarRoot } from 'reka-ui';
import { endOfMonth, endOfYear, getLocalTimeZone, isSameDay, startOfMonth, startOfYear, toCalendarDate, today } from '@internationalized/date';
import { RiCalendarLine } from '@/icons/generated/index';
import { slideBoth } from '@/aria/animate';
import MeiFloatingPanel from '@/aria/floating/mei-floating-panel.vue';
import { provideFloatingAnchor } from '@/aria/island';
import { OVERLAY_DEFAULTS, useOverlayTriggerState } from '@/aria/overlay-state';
import { useLocale } from '@/foundations/direction/direction';
import { cx } from '@/utils/cx';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiDateChipInput from './mei-date-chip-input.vue';
import MeiMonthPanel from './mei-month-panel.vue';
import { formatTriggerDate, popoverClassName as popoverChrome, triggerButtonClassName, usesLatinWeekdays } from './date-picker-styles';

defineOptions({ name: 'MeiDateRangePicker', inheritAttrs: false });

// `isOpen` / `defaultOpen` default to `undefined` (OVERLAY_DEFAULTS): Vue casts an
// absent Boolean prop to `false`, which would make the picker look "controlled as closed".
const props = withDefaults(defineProps<DateRangePickerProps>(), {
  modelValue: undefined,
  value: undefined,
  defaultValue: null,
  isDisabled: false,
  ariaLabel: '日期范围',
  placeholder: '选择日期范围',
  trigger: null,
  ...OVERLAY_DEFAULTS,
});
const emit = defineEmits<{
  'update:modelValue': [value: DateRangeValue | null];
  change: [value: DateRangeValue | null];
  'update:isOpen': [value: boolean];
}>();
const attrs = useAttrs();

const toRange = (value: DateRangeValue | null | undefined): DateRangeValue | null => (value?.start && value.end ? value : null);
const asChipDate = (date: DateValue) => toCalendarDate(date);

// The trigger button, or the external element the popover anchors to
const isExternal = computed(() => props.trigger !== null);
const ownTrigger = shallowRef<HTMLElement | null>(null);
const anchor = provideFloatingAnchor(shallowRef<HTMLElement | null>(props.trigger));
watch(
  () => props.trigger,
  (element) => {
    anchor.value = element ?? null;
  },
);
watch(
  ownTrigger,
  (element) => {
    if (!isExternal.value) anchor.value = element;
  },
  { flush: 'post' },
);

const state = useOverlayTriggerState({
  get isOpen() {
    return props.isOpen ?? props.open;
  },
  get defaultOpen() {
    return props.defaultOpen;
  },
  onOpenChange: (open) => {
    props.onOpenChange?.(open);
    emit('update:isOpen', open);
  },
});

// The value lives here unless the consumer controls it
const isControlled = computed(() => props.modelValue !== undefined || props.value !== undefined);
const internal = shallowRef<DateRangeValue | null>(toRange(props.defaultValue));
const committed = computed<DateRangeValue | null>(() =>
  isControlled.value ? toRange(props.modelValue !== undefined ? props.modelValue : props.value) : internal.value,
);

// What the calendar shows while the popover is open, until Apply commits it
const pending = shallowRef<DateRangeValue | null>(committed.value);
const openKey = ref(0);
watch(
  () => state.isOpen.value,
  (open) => {
    if (open) {
      pending.value = committed.value;
      openKey.value += 1;
    }
  },
);

const commit = (next: DateRangeValue | null) => {
  if (!isControlled.value) internal.value = next;
  emit('update:modelValue', next);
  emit('change', next);
};
const cancel = () => {
  pending.value = committed.value;
  state.close();
};

const tz = getLocalTimeZone();
const daysInRange = (value: DateRangeValue) => {
  const ms = value.end.toDate(tz).getTime() - value.start.toDate(tz).getTime();
  return Math.round(ms / 86_400_000) + 1;
};

/* Quick-select sidebar */
const now = today(tz);
const lastMonth = now.subtract({ months: 1 });
const lastYear = now.subtract({ years: 1 });
const presets = [
  { label: '今天', range: { start: now, end: now } },
  { label: '昨天', range: { start: now.subtract({ days: 1 }), end: now.subtract({ days: 1 }) } },
  { label: '过去 7 天', range: { start: now.subtract({ days: 7 }), end: now.subtract({ days: 1 }) } },
  { label: '本月', range: { start: startOfMonth(now), end: endOfMonth(now) } },
  { label: '上个月', range: { start: startOfMonth(lastMonth), end: endOfMonth(lastMonth) } },
  { label: '今年', range: { start: startOfYear(now), end: endOfYear(now) } },
  { label: '去年', range: { start: startOfYear(lastYear), end: endOfYear(lastYear) } },
  { label: '全部时间', range: { start: now.subtract({ years: 10 }), end: now } },
];
const isPresetActive = (value: DateRangeValue | null, range: DateRangeValue) =>
  Boolean(value) && isSameDay(value!.start, range.start) && isSameDay(value!.end, range.end);
const presetClasses = (range: DateRangeValue) =>
  cx(
    'w-full cursor-pointer rounded-2lg px-2 py-1.5 text-start text-body-medium text-text-primary transition-colors duration-150 ease',
    isPresetActive(pending.value, range) ? 'bg-background-tertiary-default' : 'hover:bg-background-secondary-hover',
  );

/* Footer */
const setStart = (start: DateValue) => {
  const current = pending.value;
  if (!current) return;
  pending.value = { start, end: start.compare(current.end) > 0 ? start : current.end };
};
const setEnd = (end: DateValue) => {
  const current = pending.value;
  if (!current) return;
  pending.value = { start: end.compare(current.start) < 0 ? end : current.start, end };
};
const daysLabel = computed(() => {
  const days = pending.value ? daysInRange(pending.value) : 0;
  return `已选择 ${days} 天`;
});

/* Reka reports `{ start, end }` where `end` is still missing after the first
   click; the first day then previews as a one-day range. */
const onUpdate = (value: { start?: DateValue; end?: DateValue } | undefined) => {
  const start = value?.start;
  pending.value = start ? { start, end: value?.end ?? start } : null;
};

const locale = useLocale();
const weekdayFormat = computed(() => (usesLatinWeekdays(locale.value) ? 'short' : 'narrow'));
const triggerText = computed(() =>
  committed.value
    ? `${formatTriggerDate(asChipDate(committed.value.start), locale.value)} - ${formatTriggerDate(asChipDate(committed.value.end), locale.value)}`
    : props.placeholder,
);

const summary = slideBoth({ distance: 12 });
const triggerClasses = computed(() => cx(triggerButtonClassName, attrs.class as string | undefined));
</script>

<template>
  <button
    v-if="!isExternal"
    :ref="(element) => (ownTrigger = element as HTMLElement | null)"
    type="button"
    :disabled="props.isDisabled"
    :class="triggerClasses"
    @click="state.toggle()"
  >
    <RiCalendarLine class="size-5 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
    <span class="flex items-center justify-center whitespace-nowrap px-1 text-body-medium text-text-primary">{{ triggerText }}</span>
  </button>

  <MeiFloatingPanel
    :open="state.isOpen.value"
    placement="bottom end"
    :offset="4"
    :exit-ms="150"
    :class="cx(popoverChrome, props.popoverClassName)"
    @dismiss="state.close()"
  >
    <div role="dialog" :aria-label="props.ariaLabel" class="outline-none">
      <RangeCalendarRoot
        :key="openKey"
        :model-value="pending ?? undefined"
        :number-of-months="2"
        paged-navigation
        :locale="locale"
        :weekday-format="weekdayFormat"
        :calendar-label="props.ariaLabel"
        @update:model-value="onUpdate"
      >
        <div class="flex gap-3">
          <div class="pt-4 ps-4">
            <div class="flex w-[118px] shrink-0 flex-col gap-1.5">
              <button
                v-for="preset in presets"
                :key="preset.label"
                type="button"
                :class="presetClasses(preset.range)"
                @click="pending = preset.range"
              >
                {{ preset.label }}
              </button>
            </div>
          </div>
          <div class="flex flex-col pt-2 pe-2 pb-3">
            <div class="flex gap-2">
              <MeiMonthPanel :offset="0" show-prev />
              <MeiMonthPanel :offset="1" show-next />
            </div>
            <div class="flex items-center justify-between pt-3 pe-4">
              <div class="flex items-center gap-2.5">
                <Transition :css="false" @enter="summary.onEnter" @leave="summary.onLeave">
                  <div v-if="pending" class="flex items-center gap-2.5">
                    <div class="flex items-center gap-[5px]">
                      <MeiDateChipInput :date="asChipDate(pending.start)" label="开始日期" @commit="setStart" />
                      <span class="text-body-medium text-text-secondary">-</span>
                      <MeiDateChipInput :date="asChipDate(pending.end)" label="结束日期" @commit="setEnd" />
                    </div>
                    <span class="rounded-xl bg-background-tertiary-default px-2 py-2 text-body-medium text-text-secondary">{{ daysLabel }}</span>
                  </div>
                </Transition>
              </div>
              <div class="flex items-center gap-2.5">
                <MeiButton variant="secondary" @click="cancel">取消</MeiButton>
                <MeiButton :disabled="!pending" @click="commit(pending)">应用</MeiButton>
              </div>
            </div>
          </div>
        </div>
      </RangeCalendarRoot>
    </div>
  </MeiFloatingPanel>
</template>
