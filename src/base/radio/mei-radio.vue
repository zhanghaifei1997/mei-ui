<script lang="ts">
/**
 * Ported from BoardUI `components/base/radio/radio.tsx` (`Radio`, MIT).
 *
 * Two sizes: md 16×16 dot, label Body 1/Medium; sm 14×14 dot, label Body 2/Medium.
 * Must live inside a MeiRadioGroup.
 *
 *   <MeiRadioGroup v-model="plan"><MeiRadio value="pro">专业版</MeiRadio></MeiRadioGroup>
 */
export interface RadioProps {
  /** The value this option submits and selects. */
  value: string;
  size?: RadioSize;
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { useFocusRing } from '@/aria/focus';
import { useHover } from '@/aria/hover';
import { splitControlAttrs } from '@/aria/toggle-control';
import { useRadioGroup } from './radio-group';
import MeiRadioDot from './mei-radio-dot.vue';
import type { RadioSize } from './mei-radio-dot.vue';

defineOptions({ name: 'MeiRadio', inheritAttrs: false });

const props = withDefaults(defineProps<RadioProps>(), { size: 'md', isDisabled: false });
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const group = useRadioGroup();
if (!group) throw new Error('MeiRadio must be inside a MeiRadioGroup');

const root = ref<HTMLElement | null>(null);
const input = ref<HTMLInputElement | null>(null);
const { isFocusVisible } = useFocusRing(input, { within: false });
const { isHovered } = useHover(root);
const { rootAttrs, inputAttrs: extraInputAttrs } = splitControlAttrs(attrs);

const dotStyles = {
  sm: { gap: 'gap-2', label: 'text-body-2-medium' },
  md: { gap: 'gap-2', label: 'text-body-medium' },
} as const;

const disabled = computed(() => props.isDisabled || group.isDisabled.value);
const selected = computed(() => group.value.value === props.value);

const inputBindings = computed(() => ({
  ...extraInputAttrs.value,
  type: 'radio' as const,
  name: group.name,
  value: props.value,
  checked: selected.value,
  disabled: disabled.value || undefined,
  'aria-readonly': group.isReadOnly.value || undefined,
  onChange: () => {
    if (group.isReadOnly.value) return;
    group.value.value = props.value;
  },
  // A controlled value the consumer did not change snaps the dot back
  onClick: (event: MouseEvent) => {
    if (group.isReadOnly.value) event.preventDefault();
  },
}));

const classes = computed(() =>
  cx('group inline-flex items-center select-none', dotStyles[props.size].gap, disabled.value ? 'cursor-not-allowed opacity-50' : 'cursor-pointer', rootAttrs.value.class),
);
</script>

<template>
  <label ref="root" :class="classes" :style="rootAttrs.style">
    <input ref="input" class="sr-only" v-bind="inputBindings" />
    <MeiRadioDot :selected="selected" :focus-visible="isFocusVisible" :size="props.size" />
    <span v-if="slots.default" :class="cx(dotStyles[props.size].label, 'text-text-primary')"><slot /></span>
  </label>
</template>
