/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * Which period a chart card shows. With `ranges` the card has a control — a
 * dropdown, a row of tabs or a stepper — and the chosen id is the card's
 * `range` (`v-model:range`); without them `range` is only the text of a pill.
 */
import { computed } from 'vue';
import { useControllable } from '@/aria/controllable';
import { findRange, stepRange, type ChartRange } from './chart-card-types';

export interface ChartRangeProps {
  /** The chosen range's id when there are `ranges`; otherwise the text of a static pill. */
  range?: string;
  ranges?: ChartRange[];
  /** Where an uncontrolled choice starts. Default the first range. */
  defaultRange?: string;
}

/**
 * The ranges a card has to choose from. `fallback` supplies the card's demo
 * periods while the host passes no data of its own — so a bare `<MeiCard />`
 * in a docs page has something to show.
 */
export function useChartRange<T extends ChartRange>(
  props: ChartRangeProps & { ranges?: T[] },
  onChange: (id: string) => void,
  fallback?: () => T[] | undefined,
) {
  const options = computed<T[]>(() => props.ranges ?? fallback?.() ?? []);
  // Only a choice among ranges counts as state; a lone label is just text
  const selected = useControllable<string>(
    () => (options.value.length ? props.range : undefined),
    () => props.defaultRange ?? options.value[0]?.id ?? '',
    onChange,
  );
  const current = computed<T | undefined>(() => findRange(options.value, selected.value));
  const select = (id: string) => {
    if (id !== selected.value) selected.value = id;
  };
  /** To the range `by` places away, stopping at either end. */
  const step = (by: number) => {
    const next = stepRange(options.value, selected.value, by);
    if (next) select(next.id);
  };
  const index = computed(() => (current.value ? options.value.indexOf(current.value) : -1));
  /** What the card's shell is given as its `range`: the chosen id, or the static label. Driven from here, so the two never part. */
  const pill = computed(() => (options.value.length ? selected.value : props.range));
  return {
    options,
    selected,
    current,
    select,
    step,
    pill,
    index,
    atStart: computed(() => index.value <= 0),
    atEnd: computed(() => index.value >= options.value.length - 1),
  };
}
