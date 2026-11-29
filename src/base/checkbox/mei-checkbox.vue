<script lang="ts">
/**
 * Ported from BoardUI `components/base/checkbox/checkbox.tsx` (MIT).
 * Figma source: Board UI → Checkbox (node 3699:2557 family).
 *
 * radius/sm (4px). Two sizes:
 *   md  16×16, label Body 1/Medium (14)
 *   sm  14×14, label Body 2/Medium (13)
 *
 * States (per Figma):
 *   default        bg background/primary/default, 1px border/checkbox/default, shadow/xs
 *   hover          border darkens to neutral/400
 *   checked /      Button/Primary gradient (blue/500 → blue/600) with the
 *   indeterminate  checkbox inner highlight, white 2px rounded stroke glyph;
 *                  on hover the gradient lightens to blue/400 → blue/500
 *
 * Keyboard toggling, `aria-checked="mixed"` for indeterminate, and label
 * association come from the native input the control is built on.
 *
 *   <MeiCheckbox v-model="remember">Remember me</MeiCheckbox>
 *   <MeiCheckbox default-selected is-indeterminate>Mixed</MeiCheckbox>
 */
export interface CheckboxProps extends ToggleProps {
  size?: CheckboxSize;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { TOGGLE_DEFAULTS, type ToggleProps } from '@/aria/toggle';
import { splitControlAttrs, useToggleControl, type ToggleEmits } from '@/aria/toggle-control';
import MeiCheckboxGlyph from './mei-checkbox-glyph.vue';
import { checkboxSizes } from './mei-checkbox-glyph.vue';
import type { CheckboxSize } from './mei-checkbox-glyph.vue';

defineOptions({ name: 'MeiCheckbox', inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxProps>(), { size: 'md', ...TOGGLE_DEFAULTS });
const emit = defineEmits<ToggleEmits>();
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const { root, input, inputAttrs, state } = useToggleControl(props, emit);
const { rootAttrs, inputAttrs: extraInputAttrs } = splitControlAttrs(attrs);
const s = computed(() => checkboxSizes[props.size]);

const classes = computed(() =>
  cx('group inline-flex items-center select-none', s.value.gap, state.isDisabled ? 'cursor-not-allowed' : 'cursor-pointer', rootAttrs.value.class),
);
</script>

<template>
  <label ref="root" :class="classes" :style="rootAttrs.style">
    <input ref="input" class="sr-only" v-bind="{ ...extraInputAttrs, ...inputAttrs }" />
    <MeiCheckboxGlyph
      :is-selected="state.isSelected"
      :is-indeterminate="state.isIndeterminate"
      :is-focus-visible="state.isFocusVisible"
      :is-disabled="state.isDisabled"
      :is-hovered="state.isHovered"
      :size="props.size"
    />
    <span v-if="slots.default" :class="cx(s.label, 'text-text-primary')"><slot /></span>
  </label>
</template>
