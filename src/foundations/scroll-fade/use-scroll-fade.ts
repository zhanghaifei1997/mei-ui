import { ref } from 'vue';

/** Ported from BoardUI `components/foundations/scroll-fade/scroll-fade.tsx` (MIT). */

/** Scroll distance, in px, over which the fade ramps from 0 to 1. */
export const SCROLL_FADE_DISTANCE = 24;

export function useScrollFade(distance = SCROLL_FADE_DISTANCE) {
  const progress = ref(0);
  const onScroll = (event: Event) => {
    progress.value = Math.min(1, Math.max(0, (event.currentTarget as HTMLElement).scrollTop) / distance);
  };
  const reset = () => {
    progress.value = 0;
  };
  return { progress, onScroll, reset };
}
