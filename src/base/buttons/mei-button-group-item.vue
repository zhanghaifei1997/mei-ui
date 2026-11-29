<script lang="ts">
/**
 * Ported from BoardUI `components/base/buttons/button-group.tsx` (`ButtonGroupItem`, MIT).
 * One button inside a MeiButtonGroup. `size` defaults to the group's size.
 */
export interface ButtonGroupItemProps {
  size?: 'medium' | 'small';
  /** Highlights the item like its hover state; sets aria-pressed. */
  selected?: boolean;
  iconOnly?: boolean;
  leadingIcon?: IconComponent;
  trailingIcon?: IconComponent;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';
import { directionalIconClass } from '@/utils/directional-icon';
import type { IconComponent } from '@/icons/create-icon';
import { useButtonGroupSize } from './button-group-context';

defineOptions({ name: 'MeiButtonGroupItem', inheritAttrs: false });

const props = withDefaults(defineProps<ButtonGroupItemProps>(), { selected: false, iconOnly: false });
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const styles = sortCx({
  item: [
    'inline-flex items-center justify-center gap-1 whitespace-nowrap',
    'bg-background-primary-default text-text-primary font-sans select-none cursor-pointer',
    'transition-[background-color,color] duration-150 ease',
    'outline-none focus-visible:relative focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-border-focus-ring',
    'hover:bg-background-primary-hover active:bg-background-primary-active',
    'disabled:cursor-not-allowed disabled:bg-background-primary-disabled disabled:text-text-tertiary',
  ].join(' '),
  size: {
    medium: 'h-[34px] px-3 text-body-medium',
    small: 'h-[30px] px-2.5 text-body-medium',
  },
  iconOnlySize: {
    medium: 'w-[34px] px-0',
    small: 'w-[30px] px-0',
  },
  icon: {
    medium: 'size-5 shrink-0',
    small: 'size-[18px] shrink-0',
  },
  selected: 'bg-background-primary-hover',
});

const groupSize = useButtonGroupSize(computed(() => props.size ?? 'medium'));
const size = computed(() => props.size ?? groupSize.value);

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const classes = computed(() =>
  cx(
    styles.item,
    styles.size[size.value],
    props.iconOnly && styles.iconOnlySize[size.value],
    props.selected && styles.selected,
    attrs.class as string | undefined,
  ),
);
const iconClass = (icon: IconComponent) => cx(styles.icon[size.value], directionalIconClass(icon));
const hasLabel = computed(() => !props.iconOnly && Boolean(slots.default));
</script>

<template>
  <button
    v-bind="{ type: 'button', ...restAttrs }"
    :aria-pressed="props.selected || undefined"
    :class="classes"
  >
    <component :is="props.leadingIcon" v-if="props.leadingIcon" :class="iconClass(props.leadingIcon)" aria-hidden="true" />
    <span v-if="hasLabel"><slot /></span>
    <component
      :is="props.trailingIcon"
      v-if="hasLabel && props.trailingIcon"
      :class="iconClass(props.trailingIcon)"
      aria-hidden="true"
    />
  </button>
</template>
