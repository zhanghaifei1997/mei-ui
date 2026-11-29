<script lang="ts">
/**
 * Ported from BoardUI `components/base/checkbox/checkbox-glyph.tsx` (MIT).
 *
 * The 16px (or 14px) checkbox box + tick/indeterminate glyph. Shared by the
 * standalone MeiCheckbox and MeiCheckboxCard so their visuals stay identical.
 */
export interface CheckboxGlyphProps {
  isSelected?: boolean;
  isIndeterminate?: boolean;
  isFocusVisible?: boolean;
  isDisabled?: boolean;
  isHovered?: boolean;
  size?: CheckboxSize;
}

export type CheckboxSize = 'sm' | 'md';

export const checkboxSizes: Record<CheckboxSize, { box: string; glyph: string; label: string; gap: string }> = {
  md: { box: 'size-4', glyph: 'size-4', label: 'text-body-medium', gap: 'gap-2' },
  sm: { box: 'size-3.5', glyph: 'size-3.5', label: 'text-body-2-medium', gap: 'gap-1.5' },
};
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiCheckboxGlyph' });

const props = withDefaults(defineProps<CheckboxGlyphProps>(), {
  isSelected: false,
  isIndeterminate: false,
  isFocusVisible: false,
  isDisabled: false,
  isHovered: false,
  size: 'md',
});

const s = computed(() => checkboxSizes[props.size]);
const isMarked = computed(() => props.isSelected || props.isIndeterminate);
const hover = computed(() => props.isHovered && !props.isDisabled);

const classes = computed(() =>
  cx(
    'flex shrink-0 items-center justify-center rounded-sm',
    'transition-[background-color,border-color,box-shadow] duration-150 ease',
    s.value.box,
    isMarked.value
      ? cx('bg-linear-to-b shadow-checkbox-selected', hover.value ? 'from-accent-400 to-accent-500' : 'from-accent-500 to-accent-600')
      : cx('border bg-background-primary-default shadow-xs', hover.value ? 'border-border-checkbox-hover' : 'border-border-checkbox-default'),
    props.isDisabled && 'opacity-50',
    props.isFocusVisible && 'ring-2 ring-border-focus-ring ring-offset-2',
  ),
);
</script>

<template>
  <span aria-hidden="true" :class="classes">
    <svg viewBox="0 0 16 16" fill="none" :class="s.glyph">
      <path v-if="props.isIndeterminate" d="M4.5 8H8H11.5" stroke="white" stroke-width="2" stroke-linecap="round" />
      <path
        v-else-if="props.isSelected"
        d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002"
        stroke="white"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        pathLength="1"
        class="animate-check-draw"
      />
    </svg>
  </span>
</template>
