<script lang="ts">
/**
 * Ported from BoardUI `components/foundations/scroll-fade/scroll-fade.tsx` (MIT).
 *
 * The soft top edge of an internal scroll region: a 24px masked 1px backdrop
 * blur, a 16px masked 4px blur closer to the edge, and a wash of the
 * enclosing surface colour. Each layer fades in over the first 24px
 * scrolled, so the resting state keeps a plain top edge.
 *
 *   const fade = useScrollFade();
 *   <div class="relative min-h-0 flex-1">
 *     <div @scroll="fade.onScroll" class="h-full overflow-y-auto">…</div>
 *     <MeiScrollFade :progress="fade.progress" surface-class-name="from-background-primary-default" />
 *   </div>
 *
 * Keep the header outside the scroll region, and the overlay outside the
 * scroller (it must stay put while the content moves under it). Opacity goes
 * on each layer, never on the wrapper: a translucent parent becomes the
 * backdrop root, and the blur layers would sample nothing.
 */
export interface ScrollFadeProps {
  /** 0 at rest, 1 once the region has scrolled `SCROLL_FADE_DISTANCE`. */
  progress: number;
  /**
   * The `from-*` class of the surface the region sits on, written out in
   * full so Tailwind can see it. Defaults to the primary surface.
   */
  surfaceClassName?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiScrollFade', inheritAttrs: false });

const props = withDefaults(defineProps<ScrollFadeProps>(), { surfaceClassName: 'from-background-primary-default' });
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const classes = computed(() => cx('pointer-events-none absolute inset-x-0 top-0 z-10 h-6', attrs.class as string | undefined));
const surfaceClasses = computed(() => cx('absolute inset-0 bg-linear-to-b to-transparent', props.surfaceClassName));
const layerStyle = computed(() => ({ opacity: props.progress }));
</script>

<template>
  <div v-bind="restAttrs" aria-hidden="true" :class="classes">
    <div class="absolute inset-0 backdrop-blur-[1px] [mask-image:linear-gradient(to_bottom,black,transparent)]" :style="layerStyle" />
    <div
      class="absolute inset-x-0 top-0 h-4 backdrop-blur-[4px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
      :style="layerStyle"
    />
    <div :class="surfaceClasses" :style="layerStyle" />
  </div>
</template>
