import { computed, onUnmounted, ref, watch, type ComputedRef, type Ref } from 'vue';

export interface OverlayMotionOptions {
  /**
   * How long the exit transition runs, in ms. Reka UI keeps an overlay mounted
   * until a CSS animation on it ends, so while exiting the element carries a
   * `mei-overlay-hold` animation of exactly this length (it animates an
   * internal custom property and is invisible). Match it to the `duration-*`
   * utility on the element.
   */
  exitMs: number;
  /** Set false when the element should not carry the hold animation itself (a child does). */
  hold?: boolean;
}

/**
 * React Aria's overlay motion contract, reproduced for Vue:
 *
 *   - on mount the element carries `data-entering`; it is removed two frames
 *     later, so the `transition` utility animates from the entering style
 *     (`opacity-0 scale-95 blur-[2px]`) to the resting one;
 *   - while closing it carries `data-exiting` until the element unmounts, so
 *     the same transition plays in reverse.
 *
 * The upstream class recipes (`data-[entering]:opacity-0 …`, `data-[exiting]`)
 * therefore work unchanged.
 *
 *   const { entering, exiting, holdClass, holdStyle } = useOverlayMotion(open, { exitMs: 150 });
 *   <div :data-entering="entering || undefined" :data-exiting="exiting || undefined"
 *        :class="holdClass" :style="holdStyle" />
 */
export function useOverlayMotion(open: Ref<boolean> | ComputedRef<boolean>, options: OverlayMotionOptions) {
  // True once the entering frames have played; starts settled when already closed
  const settled = ref(!open.value);
  let frame = 0;

  watch(
    open,
    (isOpen) => {
      cancelAnimationFrame(frame);
      if (!isOpen || typeof requestAnimationFrame !== 'function') {
        settled.value = true;
        return;
      }
      settled.value = false;
      let remaining = 2;
      const step = () => {
        remaining -= 1;
        if (remaining > 0) frame = requestAnimationFrame(step);
        else settled.value = true;
      };
      frame = requestAnimationFrame(step);
    },
    { immediate: true, flush: 'sync' },
  );

  onUnmounted(() => cancelAnimationFrame(frame));

  const entering = computed(() => open.value && !settled.value);
  const exiting = computed(() => !open.value);
  const holds = options.hold !== false;

  return {
    entering,
    exiting,
    /** Bind as `:class`. Present exactly while exiting, for as long as the exit takes. */
    holdClass: computed(() => (holds && exiting.value ? 'mei-overlay-hold' : undefined)),
    /** Bind as `:style`. Sets the hold animation's length. */
    holdStyle: computed(() => (holds && exiting.value ? { '--mei-hold-ms': `${options.exitMs}ms` } : undefined)),
  };
}
