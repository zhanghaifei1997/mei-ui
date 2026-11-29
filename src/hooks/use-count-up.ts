import { ref, watch, onUnmounted } from 'vue';

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Ported from BoardUI `hooks/use-count-up.ts` (MIT).
 *
 * Rolls the displayed number from its current value to `target` with an
 * ease-out curve. Used by the dashboard chart cards so headline figures
 * animate when the dataset or the hovered point changes.
 */
export function useCountUp(target: () => number, duration = 320) {
  const display = ref(target());
  let from = target();
  let raf = 0;

  watch(target, (value) => {
    if (from === value) return;
    cancelAnimationFrame(raf);
    const start = performance.now();
    const tick = (now: number) => {
      // The first frame's timestamp can precede `start`, read mid-frame in
      // this watcher; below 0 the ease would overshoot away from the target.
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const next = Math.round(from + (value - from) * easeOutCubic(t));
      from = next;
      display.value = next;
      if (t < 1) raf = requestAnimationFrame(tick);
      else from = value;
    };
    raf = requestAnimationFrame(tick);
  });

  onUnmounted(() => cancelAnimationFrame(raf));
  return display;
}
