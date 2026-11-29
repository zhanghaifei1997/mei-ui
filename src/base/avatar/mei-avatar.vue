<script lang="ts">
/**
 * Ported from BoardUI `components/base/avatar/avatar.tsx` (MIT).
 *
 * Figma source: Board UI → Avatar (styles Avatar/1…Avatar/26; used throughout
 * dashboard 1, node 3731:2932).
 *
 * Sizes used in the designs (px):
 *   xs = 20   breadcrumb workspace marks     (initials 10/15 semibold)
 *   sm = 24   table rows                     (initials 12/16 semibold)
 *   md = 32   sidebar workspace / team card  (initials 16/22 semibold)
 *   lg = 36   people cards                   (initials 18/24 semibold)
 *
 * Renders a photo when `src` is given, otherwise centered initials on a
 * tinted disc. Initial tints from Figma:
 *   neutral → bg avatar/neutral/background, text text/secondary
 *   blue    → bg color/blue/300,    text color/blue/900
 *   lime    → bg color/lime/200,    text color/lime/700
 *   pink    → bg color/pink/200,    text color/pink/500
 *
 *   <MeiAvatar size="lg" src="/avatars/livia-saris.webp" alt="Livia Saris" />
 *   <MeiAvatar size="lg" color="blue" initials="B" />
 */
export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';
export type AvatarColor = 'neutral' | 'blue' | 'lime' | 'pink';

export interface AvatarProps {
  size?: AvatarSize;
  color?: AvatarColor;
  /** Photo URL. Wins over `initials`. */
  src?: string;
  alt?: string;
  /** Fallback initials, e.g. "M". */
  initials?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';

defineOptions({ name: 'MeiAvatar', inheritAttrs: false });

const props = withDefaults(defineProps<AvatarProps>(), { size: 'md', color: 'neutral' });
const attrs = useAttrs();

const styles = sortCx({
  base: 'inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full text-center align-middle transition-[width,height,font-size] duration-200 ease',
  size: {
    xs: 'size-5 text-[10px] leading-[15px] font-semibold',
    sm: 'size-6 text-caption-1-semibold tracking-normal',
    md: 'size-8 text-headline-semibold',
    lg: 'size-9 text-[18px] leading-6 font-semibold',
  },
  color: {
    neutral: 'bg-avatar-neutral-background text-text-secondary',
    blue: 'bg-blue-300 text-blue-900',
    lime: 'bg-lime-200 text-lime-700',
    pink: 'bg-pink-200 text-pink-500',
  },
});

// `class` goes through cx() so a caller's utilities override the avatar's own
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const classes = computed(() =>
  cx(styles.base, styles.size[props.size], styles.color[props.color], attrs.class as string | undefined),
);
</script>

<template>
  <span v-bind="restAttrs" :class="classes">
    <img v-if="props.src" :src="props.src" :alt="props.alt ?? ''" loading="lazy" decoding="async" class="size-full object-cover" />
    <template v-else>{{ props.initials }}</template>
  </span>
</template>
