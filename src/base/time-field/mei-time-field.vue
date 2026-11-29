<script lang="ts">
/**
 * Ported from BoardUI `components/base/time-field/time-field.tsx` (MIT).
 *
 * Time field — a time of day typed segment by segment: a meeting start, an
 * opening hour, a reminder.
 *
 *   <MeiTimeField label="开始时间" :default-value="new Time(9, 30)" />
 *   <MeiTimeField label="闹钟" :hour-cycle="24" granularity="second" />
 *
 * Input's field (surface, hover and focus rings, invalid and disabled states,
 * two sizes) with a clock icon. The hour, minute and AM/PM segments follow the
 * locale's format and hour cycle, typing fills a segment and moves on, Up and
 * Down change the focused segment, Backspace clears it, and a value outside
 * `minValue` and `maxValue` marks the field invalid. The focused segment fills
 * with the accent colour.
 *
 * `v-model` is a `Time` from @internationalized/date, or `null` while empty.
 */
export interface TimeFieldProps {
  /** Controlled value (`v-model`). */
  modelValue?: Time | null;
  /** React Aria spelling of the controlled value. */
  value?: Time | null;
  defaultValue?: Time;
  granularity?: 'hour' | 'minute' | 'second';
  /** Force a 12 or 24 hour clock; the locale decides otherwise. */
  hourCycle?: 12 | 24;
  minValue?: Time;
  maxValue?: Time;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  locale?: string;
  label?: string;
  hint?: string;
  /** Show an info icon next to the label. */
  tooltip?: boolean | string;
  /** 36px (default) or 32px. */
  size?: InputSize;
  /** The clock by default; `null` hides it. */
  icon?: IconComponent | null;
  /** Classes on the field shell. */
  fieldClassName?: string;
}

const SEGMENT = [
  'rounded-md px-0.5 text-body-regular text-text-primary tabular-nums caret-transparent outline-none',
  'transition-colors duration-100 ease-out',
  'data-[placeholder]:text-text-tertiary',
  'data-[type=literal]:px-0 data-[type=literal]:text-text-tertiary',
  'data-[focused]:bg-accent-500 data-[focused]:text-white',
  'data-[disabled]:text-input-disabled-text',
].join(' ');
</script>

<script setup lang="ts">
import { computed, ref, useAttrs, useId } from 'vue';
import { RiInformationFill, RiTimeLine } from '@/icons/generated/index';
import type { Time } from '@internationalized/date';
import type { IconComponent } from '@/icons/create-icon';
import { useHover } from '@/aria/hover';
import { useTimeField } from '@/aria/time-field';
import { cx } from '@/utils/cx';
import MeiHintText from '@/base/input/mei-hint-text.vue';
import { inputFieldClassName } from '@/base/input/input-styles';
import type { InputSize } from '@/base/input/input-styles';
import type { EditablePart } from '@/aria/time-field';

defineOptions({ name: 'MeiTimeField', inheritAttrs: false });

const props = withDefaults(defineProps<TimeFieldProps>(), {
  modelValue: undefined,
  value: undefined,
  isDisabled: false,
  isReadOnly: false,
  isRequired: false,
  size: 'medium',
});
const emit = defineEmits<{
  'update:modelValue': [value: Time | null];
  change: [value: Time | null];
}>();
const attrs = useAttrs();
const slots = defineSlots<{ label?: () => unknown; hint?: () => unknown }>();

const field = useTimeField({
  value: () => (props.modelValue !== undefined ? props.modelValue : props.value),
  defaultValue: () => props.defaultValue,
  granularity: () => props.granularity,
  hourCycle: () => props.hourCycle,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  locale: () => props.locale,
    onChange: (next) => {
      emit('update:modelValue', next);
      emit('change', next);
    },
});

/** What a screen reader calls each segment. */
const SEGMENT_LABELS: Record<EditablePart, string> = { hour: '小时', minute: '分钟', second: '秒', dayPeriod: '上午/下午' };
/** The field's segment attributes, with the segment's name in Chinese. */
const segmentAria = (part: EditablePart) => ({ ...field.segmentAria(part), 'aria-label': SEGMENT_LABELS[part] });

const inputId = useId();
const labelId = useId();
const shellRef = ref<HTMLElement | null>(null);
const isFocusWithin = ref(false);
const { isHovered } = useHover(shellRef);

const hasLabel = computed(() => Boolean(slots.label) || Boolean(props.label));
const hasHint = computed(() => Boolean(slots.hint) || Boolean(props.hint));
const showIcon = computed(() => props.icon !== null);
const isInvalid = computed(() => field.isInvalid.value);

const fieldClasses = computed(() =>
  cx(
    inputFieldClassName({ isFocusWithin: isFocusWithin.value, isHovered: isHovered.value, isDisabled: props.isDisabled, isInvalid: isInvalid.value }, props.size),
    // Inline, not flex: the segments must order as inline content, so RTL times
    // keep reading 9:00 rather than 00:9. The shell's own line height sets the
    // line box, so it takes the segments' text style to stay 36px tall.
    'peer block cursor-text whitespace-nowrap text-body-regular',
    // Line the first segment up with Input's text: after the icon at 34px, or at 12px without one.
    showIcon.value ? 'ps-[34px]' : 'ps-3',
    props.fieldClassName,
  ),
);
const iconClasses = computed(() =>
  cx(
    'pointer-events-none absolute start-2 top-1/2 size-5 -translate-y-1/2 text-foreground-icon-tertiary',
    isInvalid.value && 'text-foreground-icon-error',
    props.isDisabled && 'text-input-disabled-foreground',
  ),
);
const segmentClasses = computed(() => cx(SEGMENT, props.isReadOnly && 'cursor-default'));

const segmentKeydown = (event: KeyboardEvent, part: EditablePart) => {
  if (props.isDisabled || props.isReadOnly) {
    // Read-only and disabled segments still let focus move on
    if (event.key !== 'Tab') event.preventDefault();
    return;
  }
  field.onSegmentKeydown(event, part);
};
const setSegment = (part: EditablePart, element: unknown) => {
  field.segmentElements.value[part] = element instanceof HTMLElement ? element : null;
};

const rootClasses = computed(() => cx('group flex w-full flex-col items-start gap-1', attrs.class as string | undefined));
/** `name` names a hidden input that carries the time for a plain form submit, as React Aria's fields do. */
const formName = computed(() => (typeof attrs.name === 'string' ? attrs.name : ''));
const formValue = computed(() => field.value.value?.toString() ?? '');
const restAttrs = computed(() => {
  const { class: _class, name: _name, ...rest } = attrs;
  return rest;
});
const onFocusout = (event: FocusEvent) => {
  if (event.relatedTarget && (event.currentTarget as HTMLElement).contains(event.relatedTarget as Node)) return;
  isFocusWithin.value = false;
  field.setFocusedPart(null);
};
</script>

<template>
  <div v-bind="restAttrs" :class="rootClasses">
    <input v-if="formName" type="hidden" :name="formName" :value="formValue" />
    <label
      v-if="hasLabel"
      :id="labelId"
      :for="inputId"
      data-label="true"
      class="flex cursor-default items-center gap-0.5 text-body-medium text-text-primary"
    >
      <slot name="label">{{ props.label }}</slot>
      <span v-if="props.isRequired" aria-hidden="true" class="text-body-medium text-text-error-primary">*</span>
      <RiInformationFill v-if="props.tooltip" class="size-4 shrink-0 text-foreground-icon-quaternary" aria-hidden="true" />
    </label>
    <div class="relative w-full">
      <div
        :id="inputId"
        ref="shellRef"
        role="group"
        :class="fieldClasses"
        :aria-labelledby="hasLabel ? labelId : ($attrs['aria-label'] as string | undefined)"
        :aria-invalid="isInvalid || undefined"
        :aria-required="props.isRequired || undefined"
        :aria-disabled="props.isDisabled || undefined"
        :aria-readonly="props.isReadOnly || undefined"
        :data-invalid="isInvalid || undefined"
        :data-disabled="props.isDisabled || undefined"
        @focusin="isFocusWithin = true"
        @focusout="onFocusout"
      >
        <span
          v-for="(segment, index) in field.segments.value"
          :key="`${segment.part}-${index}`"
          :ref="(element) => segment.editable && setSegment(segment.part as EditablePart, element)"
          v-bind="segment.editable ? segmentAria(segment.part as EditablePart) : { role: 'presentation' }"
          :data-type="segment.part"
          :data-placeholder="segment.isPlaceholder || undefined"
          :data-focused="segment.editable && field.focusedPart.value === segment.part || undefined"
          :data-disabled="props.isDisabled || undefined"
          :tabindex="segment.editable && !props.isDisabled ? 0 : undefined"
          :contenteditable="false"
          :class="segmentClasses"
          @keydown="segment.editable && segmentKeydown($event, segment.part as EditablePart)"
          @focusin="segment.editable && field.setFocusedPart(segment.part as EditablePart)"
          @click.prevent
        >{{ segment.text }}</span>
      </div>
      <component :is="props.icon ?? RiTimeLine" v-if="showIcon" aria-hidden="true" :class="iconClasses" />
    </div>
    <MeiHintText v-if="hasHint" :is-invalid="isInvalid"><slot name="hint">{{ props.hint }}</slot></MeiHintText>
  </div>
</template>
