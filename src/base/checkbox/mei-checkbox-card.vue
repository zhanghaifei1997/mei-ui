<script lang="ts">
/**
 * Ported from BoardUI `components/base/checkbox/checkbox-card.tsx` (MIT).
 * Figma source: Board UI → Checkbox items (node 3793:2966).
 *
 * Selectable card: title + description on the left, checkbox on the right.
 *   card    radius/2lg (10px), 1px border/button/default, pl 16 pr 20 py 12
 *   hover   bg background/primary/hover
 *   title   Body 1/Medium, text/primary
 *   desc    Body 1/Regular, text/secondary
 *
 * The whole card toggles the checkbox, so a click anywhere flips the state.
 *
 *   <MeiCheckboxCard v-model="on" title="Item title" description="This is for you to check." />
 */
export interface CheckboxCardProps extends ToggleProps {
  title?: string;
  description?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { TOGGLE_DEFAULTS, type ToggleProps } from '@/aria/toggle';
import { splitControlAttrs, useToggleControl, type ToggleEmits } from '@/aria/toggle-control';
import MeiCheckboxGlyph from './mei-checkbox-glyph.vue';

defineOptions({ name: 'MeiCheckboxCard', inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxCardProps>(), { ...TOGGLE_DEFAULTS });
const emit = defineEmits<ToggleEmits>();
const slots = defineSlots<{ default?: () => unknown; title?: () => unknown; description?: () => unknown }>();
const attrs = useAttrs();

const { root, input, inputAttrs, state } = useToggleControl(props, emit);
const { rootAttrs, inputAttrs: extraInputAttrs } = splitControlAttrs(attrs);

const classes = computed(() =>
  cx(
    'group flex w-full items-center justify-between gap-3 rounded-2lg border border-border-button-default py-3 pe-5 ps-4 select-none',
    'transition-colors duration-150 ease',
    state.isHovered && !state.isDisabled ? 'bg-background-primary-hover' : 'bg-background-primary-default',
    state.isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
    rootAttrs.value.class,
  ),
);
</script>

<template>
  <label ref="root" :class="classes" :style="rootAttrs.style">
    <input ref="input" class="sr-only" v-bind="{ ...extraInputAttrs, ...inputAttrs }" />
    <span class="flex min-w-0 flex-col gap-0.5">
      <span class="truncate text-body-medium text-text-primary"><slot name="title">{{ props.title }}</slot></span>
      <span v-if="slots.description || props.description != null" class="truncate text-body-regular text-text-secondary">
        <slot name="description">{{ props.description }}</slot>
      </span>
    </span>
    <span class="flex shrink-0 items-center py-1">
      <MeiCheckboxGlyph
        :is-selected="state.isSelected"
        :is-indeterminate="state.isIndeterminate"
        :is-focus-visible="state.isFocusVisible"
        :is-disabled="state.isDisabled"
        :is-hovered="state.isHovered"
      />
    </span>
  </label>
</template>
