<script lang="ts">
/**
 * Ported from BoardUI `components/base/radio/radio-card.tsx` (MIT).
 * Figma source: Board UI → checkbox items (node 3793:2966).
 *
 * Selectable radio card — the radio flavor of MeiCheckboxCard: title +
 * optional description on the left, the radio dot on the right. The whole
 * card selects the radio. Must live inside a MeiRadioGroup.
 *
 *   <MeiRadioGroup v-model="plan">
 *     <MeiRadioCard value="pro" title="专业版" description="适合正在成长的团队。" />
 *   </MeiRadioGroup>
 */
export interface RadioCardProps {
  value: string;
  title?: string;
  description?: string;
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

defineOptions({ name: 'MeiRadioCard', inheritAttrs: false });

const props = withDefaults(defineProps<RadioCardProps>(), { isDisabled: false });
const slots = defineSlots<{ default?: () => unknown; title?: () => unknown; description?: () => unknown }>();
const attrs = useAttrs();

const group = useRadioGroup();
if (!group) throw new Error('MeiRadioCard must be inside a MeiRadioGroup');

const root = ref<HTMLElement | null>(null);
const input = ref<HTMLInputElement | null>(null);
const { isFocusVisible } = useFocusRing(input, { within: false });
const { isHovered } = useHover(root);
const { rootAttrs, inputAttrs: extraInputAttrs } = splitControlAttrs(attrs);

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
  onClick: (event: MouseEvent) => {
    if (group.isReadOnly.value) event.preventDefault();
  },
}));

const classes = computed(() =>
  cx(
    'group flex w-full items-center justify-between gap-3 rounded-2lg border border-border-button-default py-3 pe-5 ps-4 select-none',
    'transition-colors duration-150 ease',
    isHovered.value && !disabled.value ? 'bg-background-primary-hover' : 'bg-background-primary-default',
    disabled.value ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
    rootAttrs.value.class,
  ),
);
</script>

<template>
  <label ref="root" :class="classes" :style="rootAttrs.style">
    <input ref="input" class="sr-only" v-bind="inputBindings" />
    <span class="flex min-w-0 flex-col gap-0.5">
      <span class="truncate text-body-medium text-text-primary"><slot name="title">{{ props.title }}</slot></span>
      <span v-if="slots.description || props.description != null" class="truncate text-body-regular text-text-secondary">
        <slot name="description">{{ props.description }}</slot>
      </span>
    </span>
    <span class="flex shrink-0 items-center py-1">
      <MeiRadioDot size="md" :selected="selected" :focus-visible="isFocusVisible" />
    </span>
  </label>
</template>
