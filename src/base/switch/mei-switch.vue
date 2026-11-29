<script lang="ts">
/**
 * Ported from BoardUI `components/base/switch/switch.tsx` (MIT).
 * Skeuomorphic toggle switch in two shapes and three sizes, built on a native
 * `role="switch"` input: keyboard toggling, focus ring and an optional label.
 *
 *   <MeiSwitch v-model="enabled" />
 *   <MeiSwitch default-selected size="lg">自动同步到云端</MeiSwitch>
 *   <MeiSwitch shape="rectangle" />
 */
export interface SwitchProps extends ToggleProps {
  size?: SwitchSize;
  shape?: SwitchShape;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { TOGGLE_DEFAULTS, type ToggleProps } from '@/aria/toggle';
import { splitControlAttrs, useToggleControl, type ToggleEmits } from '@/aria/toggle-control';
import MeiSwitchTrack from './mei-switch-track.vue';
import type { SwitchShape, SwitchSize } from './mei-switch-track.vue';

defineOptions({ name: 'MeiSwitch', inheritAttrs: false });

const props = withDefaults(defineProps<SwitchProps>(), { size: 'md', shape: 'pill', ...TOGGLE_DEFAULTS });
const emit = defineEmits<ToggleEmits>();
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const { root, input, inputAttrs, state } = useToggleControl(props, emit);
const { rootAttrs, inputAttrs: extraInputAttrs } = splitControlAttrs(attrs);

const classes = computed(() =>
  cx('group inline-flex items-center gap-2 select-none', state.isDisabled ? 'cursor-not-allowed' : 'cursor-pointer', rootAttrs.value.class),
);
</script>

<template>
  <label ref="root" :class="classes" :style="rootAttrs.style">
    <input ref="input" class="sr-only" role="switch" v-bind="{ ...extraInputAttrs, ...inputAttrs }" />
    <MeiSwitchTrack
      :state="{ isSelected: state.isSelected, isDisabled: state.isDisabled, isFocusVisible: state.isFocusVisible }"
      :size="props.size"
      :shape="props.shape"
    />
    <span v-if="slots.default" class="text-body-medium text-text-primary"><slot /></span>
  </label>
</template>
