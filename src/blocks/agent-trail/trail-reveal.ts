/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The pacing behind an agent trail (TaskList, WebSearch): rows land one at a
 * time, each after its own pause, until the whole trail is on screen.
 *
 * The count can be driven from outside. A host that knows how far its agent
 * really got — it is feeding real events — passes that count as `revealed`
 * and the internal timer stays out of the way; one that only has a script of
 * what will happen lets the timer run.
 *
 *   const trail = useTrailReveal({
 *     total: () => rows.value.length,
 *     revealed: () => props.revealed,
 *     delay: (index) => rows.value[index]?.dwell ?? 800,
 *   });
 */
import { computed, onUnmounted, ref, watch } from 'vue';

export interface TrailRevealOptions {
  /** How many units the trail has in total. */
  total: () => number;
  /** Controlled count of landed units. While this is a number the timer does not run. */
  revealed?: () => number | undefined;
  /** Pause before the first unit lands, ms. Default 0. */
  startDelay?: number;
  /** Pause before unit `index` (0-based) lands, ms. */
  delay: (index: number) => number;
  /** Run the timer on mount. Default true. */
  running?: () => boolean;
}

export function useTrailReveal(options: TrailRevealOptions) {
  const landed = ref(0);
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Bumped on every stop/start so a timer that was already queued knows it is stale
  let run = 0;

  const controlled = computed(() => options.revealed?.() !== undefined);
  const shown = computed(() => {
    const count = controlled.value ? (options.revealed?.() ?? 0) : landed.value;
    return Math.max(0, Math.min(count, options.total()));
  });
  const done = computed(() => options.total() > 0 && shown.value >= options.total());

  const stop = () => {
    run += 1;
    clearTimeout(timer);
  };

  const schedule = (index: number) => {
    const current = run;
    const wait = index === 0 ? (options.startDelay ?? 0) : options.delay(index);
    timer = setTimeout(() => {
      if (current !== run) return;
      landed.value = index + 1;
      if (index + 1 < options.total()) schedule(index + 1);
    }, wait);
  };

  /** Start over from nothing. */
  const start = () => {
    stop();
    landed.value = 0;
    if (controlled.value || (options.running && !options.running()) || options.total() === 0) return;
    schedule(0);
  };

  // Resume the timer where a controlled count left off, once the host lets go
  watch(controlled, (isControlled, was) => {
    if (isControlled === was) return;
    stop();
    if (!isControlled && (!options.running || options.running())) {
      const next = landed.value;
      if (next < options.total()) schedule(next);
    }
  });
  watch(
    () => options.total(),
    () => {
      if (!controlled.value) start();
    },
  );
  if (options.running) {
    watch(options.running, (running) => {
      if (running) start();
      else stop();
    });
  }

  onUnmounted(stop);
  if (!controlled.value && (!options.running || options.running())) start();

  return { shown, done, controlled, start, stop };
}
