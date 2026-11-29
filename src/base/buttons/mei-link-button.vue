<script lang="ts">
/**
 * Ported from BoardUI `components/base/buttons/link-button.tsx` (MIT).
 *
 * Link button — an inline text action styled like a link, sized on the same
 * scale as MeiButton but without the container: no fill, no border, just the
 * label (plus optional icons) with an underline on hover.
 *
 * Variant / size matrix (mirrors Button's structure):
 *   Variant = primary (blue/600 text) | secondary (text/secondary)
 *   Size    = medium (Body 1/Medium, 20px icons)
 *           | small  (Body 1/Medium, 18px icons)
 *           | xs     (Caption 1/Semibold, 14px icons)
 *
 * Renders an `<a>` when `href` is passed, otherwise a `<button>`.
 *
 *   <MeiLinkButton :trailing-icon="RiArrowRightLine" @click="learnMore">Learn more</MeiLinkButton>
 *   <MeiLinkButton href="/docs" variant="secondary">Docs</MeiLinkButton>
 */
export interface LinkButtonProps {
  variant?: 'primary' | 'secondary';
  size?: 'medium' | 'small' | 'xs';
  leadingIcon?: IconComponent;
  trailingIcon?: IconComponent;
  /** Disable the action; on a link it removes the href and sets `aria-disabled`. */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';
import { directionalIconClass } from '@/utils/directional-icon';
import type { IconComponent } from '@/icons/create-icon';

defineOptions({ name: 'MeiLinkButton', inheritAttrs: false });

const props = withDefaults(defineProps<LinkButtonProps>(), {
  variant: 'primary',
  size: 'medium',
  disabled: false,
});
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const styles = sortCx({
  base: [
    'inline-flex items-center justify-center gap-1 whitespace-nowrap',
    'font-sans select-none cursor-pointer rounded-sm',
    'underline-offset-3 hover:underline',
    'transition-colors duration-150 ease',
    'outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus-ring',
    'disabled:cursor-not-allowed disabled:no-underline aria-disabled:cursor-not-allowed aria-disabled:no-underline',
  ].join(' '),
  size: {
    medium: 'text-body-medium',
    small: 'text-body-medium',
    xs: 'text-caption-1-semibold',
  },
  icon: {
    medium: 'size-5 shrink-0',
    small: 'size-[18px] shrink-0',
    xs: 'size-3.5 shrink-0',
  },
  // Hover keeps the resting color — the underline is the hover cue; only
  // the press darkens.
  variant: {
    primary: [
      'text-accent-600 active:text-accent-800',
      'disabled:text-text-tertiary aria-disabled:text-text-tertiary',
    ].join(' '),
    secondary: [
      'text-text-secondary active:text-text-primary',
      'disabled:text-text-tertiary aria-disabled:text-text-tertiary',
    ].join(' '),
  },
});

const isAnchor = computed(() => typeof attrs.href === 'string' && attrs.href !== '');
const tag = computed(() => (isAnchor.value ? 'a' : 'button'));

const elementAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  if (isAnchor.value) {
    const { href, ...anchorRest } = rest;
    return {
      ...anchorRest,
      href: props.disabled ? undefined : href,
      'aria-disabled': props.disabled || undefined,
    };
  }
  return { type: 'button', ...rest, disabled: props.disabled };
});

const classes = computed(() => cx(styles.base, styles.size[props.size], styles.variant[props.variant], attrs.class as string | undefined));
const iconClass = (icon: IconComponent) => cx(styles.icon[props.size], directionalIconClass(icon));
</script>

<template>
  <component :is="tag" v-bind="elementAttrs" :class="classes">
    <component :is="props.leadingIcon" v-if="props.leadingIcon" :class="iconClass(props.leadingIcon)" aria-hidden="true" />
    <span v-if="slots.default"><slot /></span>
    <component :is="props.trailingIcon" v-if="props.trailingIcon" :class="iconClass(props.trailingIcon)" aria-hidden="true" />
  </component>
</template>
