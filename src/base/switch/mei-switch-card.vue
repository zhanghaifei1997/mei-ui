<script lang="ts">
/**
 * Ported from BoardUI `components/base/switch/switch-card.tsx` (MIT).
 *
 * Selectable settings card: title + description on the left, Switch on the
 * right. The whole card toggles, so a click anywhere flips the state — the
 * switch counterpart to MeiCheckboxCard. Card chrome mirrors CheckboxCard,
 * but with rounded-xl (12px) corners.
 *
 *   <MeiSwitchCard v-model="push" :icon="RiNotification4Line" title="推送通知"
 *                  description="有需要你关注的事时通知你。" />
 */
export interface SwitchCardProps extends ToggleProps {
  title?: string;
  description?: string;
  /** Optional 24×24 leading icon — pass a Remix Icon component. */
  icon?: IconComponent;
  size?: SwitchSize;
  shape?: SwitchShape;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { TOGGLE_DEFAULTS, type ToggleProps } from '@/aria/toggle';
import { splitControlAttrs, useToggleControl, type ToggleEmits } from '@/aria/toggle-control';
import type { IconComponent } from '@/icons/create-icon';
import MeiSwitchTrack from './mei-switch-track.vue';
import type { SwitchShape, SwitchSize } from './mei-switch-track.vue';

defineOptions({ name: 'MeiSwitchCard', inheritAttrs: false });

const props = withDefaults(defineProps<SwitchCardProps>(), { size: 'md', shape: 'pill', ...TOGGLE_DEFAULTS });
const emit = defineEmits<ToggleEmits>();
const slots = defineSlots<{ default?: () => unknown; title?: () => unknown; description?: () => unknown }>();
const attrs = useAttrs();

const { root, input, inputAttrs, state } = useToggleControl(props, emit);
const { rootAttrs, inputAttrs: extraInputAttrs } = splitControlAttrs(attrs);

const classes = computed(() =>
  cx(
    'group flex w-full items-center justify-between gap-3 rounded-xl border border-border-button-default py-3 pe-5 ps-4 select-none',
    'transition-colors duration-150 ease',
    state.isHovered && !state.isDisabled ? 'bg-background-primary-hover' : 'bg-background-primary-default',
    state.isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
    rootAttrs.value.class,
  ),
);
</script>

<template>
  <label ref="root" :class="classes" :style="rootAttrs.style">
    <input ref="input" class="sr-only" role="switch" v-bind="{ ...extraInputAttrs, ...inputAttrs }" />
    <span class="flex min-w-0 items-center gap-3">
      <component :is="props.icon" v-if="props.icon" class="size-6 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
      <span class="flex min-w-0 flex-col gap-0.5">
        <span class="truncate text-body-medium text-text-primary"><slot name="title">{{ props.title }}</slot></span>
        <span v-if="slots.description || props.description != null" class="truncate text-body-regular text-text-secondary">
          <slot name="description">{{ props.description }}</slot>
        </span>
      </span>
    </span>
    <span class="flex shrink-0 items-center">
      <MeiSwitchTrack
        :state="{ isSelected: state.isSelected, isDisabled: state.isDisabled, isFocusVisible: state.isFocusVisible }"
        :size="props.size"
        :shape="props.shape"
      />
    </span>
  </label>
</template>
