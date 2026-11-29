/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * The box a Cartesian chart is drawn in. The card measures its own element;
 * the plot is what is left of it once the axes have had their room.
 */
import { computed, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { niceTicks } from '@/charts/dashboard/chart-math';

export interface CartesianFrame {
  /** Where the plot starts, after the y labels. */
  left: number;
  /** Where it ends, before the labels of a right axis. */
  right: number;
  top: number;
  /** Where it ends, above the category labels. */
  bottom: number;
}

export interface CartesianInsets {
  /** Room for the y labels. Default 44. */
  left?: number;
  /** Room after the plot, for a right axis. Default 8. */
  right?: number;
  /** Room above the plot. Default 8. */
  top?: number;
  /** Room for the category labels. Default 30. */
  bottom?: number;
}

/** Round ticks from zero up to a round value that covers `max`: the lines a y axis is drawn on. */
export function ticksCovering(max: number, count = 4): number[] {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 1;
  const ticks = niceTicks(safeMax, count);
  const last = ticks[ticks.length - 1] ?? 0;
  return last >= safeMax ? ticks : [...ticks, last + (ticks[1] ?? safeMax)];
}

/**
 * `insets` may change with the card: a ref, or a getter for insets that follow a prop.
 */
export function usePlotBox(element: Ref<HTMLElement | null>, insets?: MaybeRefOrGetter<CartesianInsets | undefined>) {
  const { width, height } = useElementSize(element);
  const frame = computed<CartesianFrame>(() => {
    const room = toValue(insets);
    const left = room?.left ?? 44;
    const right = Math.max(left + 1, width.value - (room?.right ?? 8));
    const top = room?.top ?? 8;
    const bottom = Math.max(top + 1, height.value - (room?.bottom ?? 30));
    return { left, right, top, bottom };
  });
  return { width, height, frame };
}
