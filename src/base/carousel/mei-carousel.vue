<script lang="ts">
/**
 * Ported from BoardUI `components/base/carousel/carousel.tsx` (MIT).
 *
 * Gallery carousel: a horizontal run of cards you slide through.
 *
 * Built on native scrolling with CSS scroll-snap rather than a transformed
 * track. That is the whole design decision, and it buys a lot: touch swipe,
 * trackpad gestures, momentum, and keyboard scrolling all work without a line
 * of JavaScript, and the browser handles sub-pixel positioning better than a
 * translate ever does. JS is only here to answer three questions the DOM will
 * not answer on its own — which card is showing, and whether either end has
 * been reached.
 *
 * Positions are read from each item's viewport bounds instead of being computed
 * from a card width, so items of different widths, responsive widths, or a
 * changed gap all keep working without the maths going stale.
 *
 * Follows the APG carousel pattern for naming: the region is a labelled group
 * that announces itself as a carousel, each item announces its position, and
 * the controls are real buttons that disable at the ends.
 *
 *   <MeiCarousel aria-label="精选图片">
 *     <MeiCarouselItem>…</MeiCarouselItem>
 *   </MeiCarousel>
 */
export interface CarouselProps {
  /** Names the carousel for assistive tech — give it one. */
  ariaLabel?: string;
  /** Prev/next buttons above the track. */
  showArrows?: boolean;
  /** Position indicator below the track. */
  showDots?: boolean;
  /** Where a card comes to rest when it snaps. */
  align?: 'start' | 'center';
  /** Gap between cards, in px. */
  gap?: number;
}
</script>

<script setup lang="ts">
import { computed, cloneVNode, onMounted, onUnmounted, ref, useAttrs } from 'vue';
import { RiArrowLeftSLine, RiArrowRightSLine } from '@/icons/generated';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import { useDirection } from '@/foundations/direction/direction';
import { inlineScrollOffset, scrollOffsetForItem } from '@/utils/scroll-direction';
import { slotVNodes } from '@/utils/vnode';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiCarousel', inheritAttrs: false });

const props = withDefaults(defineProps<CarouselProps>(), { showArrows: true, showDots: true, align: 'start', gap: 16 });
const attrs = useAttrs();
const slots = defineSlots<{ default?: () => unknown }>();

const trackRef = ref<HTMLElement | null>(null);
const direction = useDirection();
const active = ref(0);
const atStart = ref(true);
const atEnd = ref(false);

const children = computed(() => slotVNodes(slots.default));
const count = computed(() => children.value.length);

// The position label is applied here so callers never have to hand-number
// their own slides.
const slides = computed(() =>
  children.value.map((child, index) => cloneVNode(child, { ariaLabel: `第 ${index + 1} 张，共 ${count.value} 张` })),
);

const items = () => Array.from(trackRef.value?.children ?? []) as HTMLElement[];

const measure = () => {
  const track = trackRef.value;
  if (!track) return;

  // 1px of slack: scrollLeft is fractional on hi-DPI displays, so an exact
  // comparison leaves the end arrow enabled on a fully scrolled track.
  const offset = inlineScrollOffset(track.scrollLeft, direction.value);
  const start = offset <= 1;
  const end = offset >= track.scrollWidth - track.clientWidth - 1;
  atStart.value = start;
  atEnd.value = end;

  const all = items();
  if (all.length === 0) return;

  // At the far end the last cards share the viewport, so the final card can
  // never reach the start edge and "nearest" would settle on the one before
  // it — leaving the last dot permanently unlit and making a click on it look
  // broken. The ends are therefore pinned rather than measured.
  if (end) {
    active.value = all.length - 1;
    return;
  }
  if (start) {
    active.value = 0;
    return;
  }

  let nearest = 0;
  let shortest = Number.POSITIVE_INFINITY;
  all.forEach((item, index) => {
    const distance = Math.abs(scrollOffsetForItem(track.getBoundingClientRect(), item.getBoundingClientRect(), 0, direction.value, props.align));
    if (distance < shortest) {
      shortest = distance;
      nearest = index;
    }
  });
  active.value = nearest;
};

onMounted(() => {
  const track = trackRef.value;
  if (!track) return;
  // ResizeObserver fires once on observe, which is what takes the first measurement.
  const observer = new ResizeObserver(measure);
  observer.observe(track);
  track.addEventListener('scroll', measure, { passive: true });
  onUnmounted(() => {
    observer.disconnect();
    track.removeEventListener('scroll', measure);
  });
});

const scrollToIndex = (index: number) => {
  const track = trackRef.value;
  const target = items()[Math.max(0, Math.min(index, count.value - 1))];
  if (!track || !target) return;
  // `matchMedia` rather than a hook: this runs on click, so reading the
  // preference at that moment is both current and cheap.
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const left = scrollOffsetForItem(track.getBoundingClientRect(), target.getBoundingClientRect(), track.scrollLeft, direction.value, props.align);
  track.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
};

const classes = computed(() => cx('flex w-full flex-col gap-4', attrs.class as string | undefined));
const trackClasses = computed(() =>
  cx(
    'relative flex w-full overflow-x-auto overscroll-x-contain outline-none',
    'snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
    'focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2',
    props.align === 'center' && '[&>*]:snap-center',
  ),
);
const dotClasses = (index: number) =>
  cx(
    'h-1.5 cursor-pointer rounded-full transition-all duration-200 ease-out',
    index === active.value ? 'w-4 bg-text-primary' : 'w-1.5 bg-background-tertiary-default hover:bg-border-button-active',
  );
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
    <div v-bind="restAttrs" role="group" :dir="direction" aria-roledescription="轮播" :aria-label="props.ariaLabel" :class="classes">
    <div v-if="props.showArrows && count > 0" class="flex items-center justify-end gap-2">
      <MeiIconButton :icon="RiArrowLeftSLine" size="small" aria-label="上一张" :disabled="atStart" @click="scrollToIndex(active - 1)" />
      <MeiIconButton :icon="RiArrowRightSLine" size="small" aria-label="下一张" :disabled="atEnd" @click="scrollToIndex(active + 1)" />
    </div>

    <!-- `tabindex` makes the track focusable so it can be scrolled with the
         arrow keys, which is the browser's own behaviour once it has focus.
         The scrollbar is hidden inline rather than through a global class, so
         the component stays self-contained. -->
    <div ref="trackRef" tabindex="0" :class="trackClasses" :style="{ gap: `${props.gap}px` }">
      <component :is="slide" v-for="(slide, index) in slides" :key="children[index]?.key ?? index" />
    </div>

    <div v-if="props.showDots && count > 1" class="flex items-center justify-center gap-1.5">
      <button
        v-for="index in count"
        :key="index - 1"
        type="button"
        :aria-label="`第 ${index} 张`"
        :aria-current="index - 1 === active"
        :class="dotClasses(index - 1)"
        @click="scrollToIndex(index - 1)"
      />
    </div>
  </div>
</template>
