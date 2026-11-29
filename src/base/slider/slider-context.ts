import { inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue';

/**
 * Ported from BoardUI `components/base/slider/slider.tsx` (MIT).
 *
 * What MeiSliderBase shares with its thumbs: the current values, which thumb is
 * being dragged, the labels, and how a value is written out.
 */
export interface SliderContextValue {
  /** The current values, one per thumb. */
  values: ComputedRef<number[]>;
  /** Index of the thumb being dragged, or `null`. */
  draggingIndex: Ref<number | null>;
  /** Accessible name of every thumb. */
  thumbLabels: string[];
  /** More than one thumb. */
  isRange: boolean;
  isDisabled: ComputedRef<boolean>;
  /** Show the exact value in a persistent bubble above each thumb. */
  showTooltip: boolean;
  /** Custom visual formatter for the value bubbles. */
  formatValue?: (value: number, index: number) => string;
  /** A value as the locale writes it (the bubble's default). */
  format: (value: number) => string;
}

export const SliderContextKey: InjectionKey<SliderContextValue> = Symbol('MeiSlider');

export function provideSlider(context: SliderContextValue) {
  provide(SliderContextKey, context);
}

export function useSlider(): SliderContextValue {
  const context = inject(SliderContextKey, null);
  if (!context) throw new Error('MeiSliderThumb must be inside a MeiSlider / MeiRangeSlider');
  return context;
}
