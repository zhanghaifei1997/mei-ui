<script lang="ts">
/**
 * Ported from BoardUI `components/base/buttons/icon-button.tsx` (MIT).
 * Figma source: Board UI → dashboard 1 icon-only buttons (notification button
 * node 3731:3035, table row actions nodes 3731:3284/3287/3290).
 *
 * Square icon-only button. Unlike MeiButton (whose small size is radius/lg with
 * an 18px icon), the icon button keeps radius/2lg (10px) at both sizes:
 *
 *            container   padding   icon
 *   medium   36×36       8         20×20
 *   small    32×32       8         16×16
 *
 * One variant in the designs: secondary (white fill, border/button/default,
 * shadow/xs). Hover/active/disabled states reuse the secondary Button tokens.
 *
 *   <MeiIconButton :icon="RiNotification3Line" aria-label="Notifications" />
 */
export interface IconButtonProps {
  icon: IconComponent;
  size?: 'medium' | 'small';
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';
import { directionalIconClass } from '@/utils/directional-icon';
import type { IconComponent } from '@/icons/create-icon';

defineOptions({ name: 'MeiIconButton', inheritAttrs: false });

const props = withDefaults(defineProps<IconButtonProps>(), { size: 'medium' });
const attrs = useAttrs();

const styles = sortCx({
  base: [
    'relative inline-flex shrink-0 items-center justify-center overflow-visible rounded-2lg',
    'bg-background-primary-default text-foreground-icon-primary',
    'border border-border-button-default shadow-xs',
    'select-none cursor-pointer',
    'transition-[background-color,border-color,box-shadow,color] duration-150 ease',
    'outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus-ring',
    'hover:bg-background-primary-hover hover:border-border-button-hover',
    'active:bg-background-primary-active active:border-border-button-active',
    'disabled:cursor-not-allowed disabled:bg-background-primary-disabled disabled:border-border-button-default disabled:text-icon-button-disabled-foreground disabled:opacity-60 disabled:shadow-none',
  ].join(' '),
  size: {
    medium: 'size-9',
    small: 'size-8',
  },
  icon: {
    medium: 'size-5 shrink-0',
    small: 'size-4 shrink-0',
  },
});

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const classes = computed(() => cx(styles.base, styles.size[props.size], attrs.class as string | undefined));
const iconClass = computed(() => cx(styles.icon[props.size], directionalIconClass(props.icon)));
</script>

<template>
  <button v-bind="{ type: 'button', ...restAttrs }" :class="classes">
    <component :is="props.icon" :class="iconClass" aria-hidden="true" />
  </button>
</template>
