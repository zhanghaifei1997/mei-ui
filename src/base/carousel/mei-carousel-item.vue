<script lang="ts">
/**
 * Ported from BoardUI `components/base/carousel/carousel.tsx` (MIT).
 *
 * One card of a MeiCarousel, filling the track so exactly one is in view per
 * slide. Width lives here rather than on the track, so `class` can override it
 * for a gallery that shows a peek of the next card.
 *
 *   <MeiCarouselItem>…</MeiCarouselItem>
 *   <MeiCarouselItem class="w-[85%]">…</MeiCarouselItem>
 */
export interface CarouselItemProps {}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiCarouselItem', inheritAttrs: false });

defineProps<CarouselItemProps>();
const attrs = useAttrs();

const classes = computed(() => cx('w-full shrink-0 snap-start', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div role="group" aria-roledescription="幻灯片" :class="classes" v-bind="restAttrs"><slot /></div>
</template>
