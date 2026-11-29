<script lang="ts">
/**
 * Ported from BoardUI `components/base/buttons/icon-button.tsx` (`IconLinkButton`, MIT).
 * The anchor counterpart to MeiIconButton for external and navigational actions.
 *
 *   <MeiIconLinkButton href="/docs" :icon="RiBookOpenLine" aria-label="Documentation" />
 */
export interface IconLinkButtonProps {
  icon: IconComponent;
  size?: 'medium' | 'small';
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';
import { directionalIconClass } from '@/utils/directional-icon';
import type { IconComponent } from '@/icons/create-icon';

defineOptions({ name: 'MeiIconLinkButton', inheritAttrs: false });

const props = withDefaults(defineProps<IconLinkButtonProps>(), { size: 'medium' });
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
  <a v-bind="restAttrs" :class="classes">
    <component :is="props.icon" :class="iconClass" aria-hidden="true" />
  </a>
</template>
