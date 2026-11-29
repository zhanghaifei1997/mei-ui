<script lang="ts">
/**
 * Ported from BoardUI `components/base/date-picker/date-picker.tsx` (MIT).
 * Figma source: Board UI → "Calendar_single" (node 3879:6708).
 *
 * A single-date picker: trigger button opens a popover with one month (both
 * nav chevrons work — there is only one month to navigate) and a footer with
 * an editable "YYYY/MM/DD" chip plus 取消 / 应用.
 *
 *   <MeiDatePicker v-model="date" aria-label="配送日期" />
 *   <MeiDatePicker v-model="date" :trigger="switcher" v-model:is-open="open" />
 *
 * The trigger shows the committed date; 应用 commits the picked one, 取消
 * restores it. `v-model` is a `CalendarDate` from @internationalized/date, or
 * `null`. Pass `trigger` to anchor the popover to your own element instead of
 * the built-in button (which is hidden then); pair it with `isOpen` /
 * `onOpenChange` for full external control.
 */
export interface DatePickerProps {
  /** Controlled value (`v-model`). */
  modelValue?: CalendarDate | null;
  /** React Aria spelling of the controlled value. */
  value?: CalendarDate | null;
  defaultValue?: CalendarDate | null;
  isDisabled?: boolean;
  /** Accessible name of the dialog. Default "日期". */
  ariaLabel?: string;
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
import { CalendarRoot } from 'reka-ui';
import { CalendarDate, type DateValue } from '@internationalized/date';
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
import { formatTriggerDate, popoverClassName, triggerButtonClassName, usesLatinWeekdays } from './date-picker-styles';

defineOptions({ name: 'MeiDatePicker', inheritAttrs: false });

// `isOpen` / `defaultOpen` default to `undefined` (OVERLAY_DEFAULTS): Vue casts an
// absent Boolean prop to `false`, which would make the picker look "controlled as closed".
const props = withDefaults(defineProps<DatePickerProps>(), {
  modelValue: undefined,
  value: undefined,
  defaultValue: null,
  isDisabled: false,
  ariaLabel: '日期',
  trigger: null,
  ...OVERLAY_DEFAULTS,
});
const emit = defineEmits<{
  'update:modelValue': [value: CalendarDate | null];
  change: [value: CalendarDate | null];
  'update:isOpen': [value: boolean];
}>();
const attrs = useAttrs();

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
const internal = shallowRef<CalendarDate | null>(props.defaultValue);
const committed = computed<CalendarDate | null>(() =>
  isControlled.value ? ((props.modelValue !== undefined ? props.modelValue : props.value) ?? null) : internal.value,
);

// What the calendar shows while the popover is open, until Apply commits it
const pending = shallowRef<CalendarDate | null>(committed.value);
// Re-sync the displayed month and selection every time the popover opens.
// Reka's calendar keeps its own visible month for as long as it stays mounted,
// so it is remounted (`openKey`) to show the month of the current value.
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

const commit = (next: CalendarDate | null) => {
  if (!isControlled.value) internal.value = next;
  emit('update:modelValue', next);
  emit('change', next);
  state.close();
};
const cancel = () => {
  pending.value = committed.value;
  state.close();
};

const locale = useLocale();
const weekdayFormat = computed(() => (usesLatinWeekdays(locale.value) ? 'short' : 'narrow'));
const triggerText = computed(() => (committed.value ? formatTriggerDate(committed.value, locale.value) : '选择日期'));

// The date summary rises into place and drops away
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
    :class="popoverClassName"
    @dismiss="state.close()"
  >
    <div role="dialog" :aria-label="props.ariaLabel" class="outline-none">
      <CalendarRoot
        :key="openKey"
        :model-value="pending ?? undefined"
        :locale="locale"
        :weekday-format="weekdayFormat"
        :calendar-label="props.ariaLabel"
        @update:model-value="(value: DateValue | DateValue[] | undefined) => (pending = value as CalendarDate)"
      >
        <div class="flex flex-col pt-2 pe-2 pb-3 ps-2">
          <MeiMonthPanel :offset="0" show-prev show-next />
          <div class="flex items-center justify-between pt-3 pe-4 ps-4">
            <div>
              <Transition :css="false" @enter="summary.onEnter" @leave="summary.onLeave">
                <div v-if="pending">
                  <MeiDateChipInput :date="pending" label="日期" @commit="(date: CalendarDate) => (pending = date)" />
                </div>
              </Transition>
            </div>
            <div class="flex items-center gap-2.5">
              <MeiButton variant="secondary" @click="cancel">取消</MeiButton>
              <MeiButton :disabled="!pending" @click="commit(pending)">应用</MeiButton>
            </div>
          </div>
        </div>
      </CalendarRoot>
    </div>
  </MeiFloatingPanel>
</template>
