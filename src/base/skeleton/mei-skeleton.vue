<script lang="ts">
/**
 * Ported from BoardUI `components/base/skeleton/skeleton.tsx` (MIT).
 *
 * Skeleton — placeholders in the shape of the content that is on its way.
 *
 *   <MeiSkeleton shape="circle" class="size-10" />
 *   <MeiSkeletonText :lines="3" />
 *   <MeiSkeleton :is-loaded="user != null"><MeiAvatar … /></MeiSkeleton>
 *
 * Blocks are tinted from the text colour at 8%, so they show on any surface
 * in both themes (a fixed grey disappears on dark cards). A soft band of
 * light, eased to its peak with no hard edge, sweeps them at one steady pace,
 * so the blocks of a card light up in step as a single wave. It mirrors in
 * RTL and gives way to a gentle opacity pulse under reduced motion. The
 * sheen lives in globals.css (`.bui-skeleton`).
 *
 * With children, a Skeleton sizes itself to them: it lays the real content
 * out invisibly, then, once `isLoaded`, cross-fades the block away while the
 * content sharpens in from a 4px blur.
 *
 * Skeletons are hidden from assistive technology; mark the region that is
 * loading with `aria-busy`.
 */
export type SkeletonShape = 'rect' | 'text' | 'circle';

export interface SkeletonProps {
  /** `rect` (radius 12, default), `text` (radius 6), or `circle`. */
  shape?: SkeletonShape;
  /** With children: show them once true, blurring them in. */
  isLoaded?: boolean;
  /** Real content to measure the placeholder from and reveal when loaded. */
  // `class` and `style` size and place it: `h-4 w-40`, `size-10`, …
}

export interface SkeletonTextProps {
  /** Number of lines. Default 3; the last one runs 60% wide. */
  lines?: number;
  /** Line height, matched to the text it stands in for. Default `h-3.5` (Body 1). */
  lineClassName?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';

defineOptions({ name: 'MeiSkeleton', inheritAttrs: false });

const props = withDefaults(defineProps<SkeletonProps>(), { shape: 'rect', isLoaded: false });
const attrs = useAttrs();
const slots = defineSlots<{ default?: () => unknown }>();

const styles = sortCx({
  block: 'bui-skeleton block bg-text-primary/8',
  shape: {
    rect: 'rounded-xl',
    text: 'rounded-md',
    circle: 'rounded-full',
  },
});

const FADE = 'transition-[opacity,filter] duration-300 ease-out motion-reduce:transition-none';

const withChildren = computed(() => slots.default !== undefined);

// `class` goes through cx(); `style` and the rest land on the outer element
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const blockClasses = computed(() =>
  cx(styles.block, 'relative', styles.shape[props.shape], attrs.class as string | undefined),
);
const wrapperClasses = computed(() => cx('relative block', attrs.class as string | undefined));
const contentClasses = computed(() => cx('block', FADE, props.isLoaded ? 'opacity-100 blur-[0px]' : 'opacity-0 motion-safe:blur-[4px]'));
const overlayClasses = computed(() =>
  cx(styles.block, styles.shape[props.shape], 'pointer-events-none absolute inset-0', FADE, props.isLoaded && 'opacity-0'),
);
</script>

<template>
  <span v-if="!withChildren" aria-hidden="true" :class="blockClasses" v-bind="restAttrs" />
  <span v-else :class="wrapperClasses" v-bind="restAttrs">
    <span :aria-hidden="!props.isLoaded || undefined" :inert="!props.isLoaded" :class="contentClasses"><slot /></span>
    <span aria-hidden="true" :class="overlayClasses" />
  </span>
</template>
