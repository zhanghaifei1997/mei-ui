import { computed } from 'vue';

/**
 * The value maths and accessible text of React Aria's `ProgressBar` and
 * `Meter`: the percentage within the range, and the text assistive technology
 * reads — the caller's label if given, else the value formatted for the locale
 * (a percentage by default).
 */
export interface ProgressValueOptions {
  value?: number | null;
  minValue?: number;
  maxValue?: number;
  /** A fixed text for the value, e.g. "7.2 of 10 GB". */
  valueLabel?: string | undefined;
  /** Format the number yourself, e.g. with a unit. */
  getValueLabel?: ((values: { value: number; min: number; max: number }) => string) | undefined;
  /** `Intl.NumberFormatOptions` for the value; defaults to a percentage. */
  formatOptions?: Intl.NumberFormatOptions | undefined;
  isIndeterminate?: boolean;
}

export function useProgressValue(options: ProgressValueOptions) {
  const min = () => options.minValue ?? 0;
  const max = () => options.maxValue ?? 100;
  const value = () => options.value ?? 0;

  const percentage = computed(() => {
    const range = max() - min();
    if (range <= 0) return 0;
    return Math.min(100, Math.max(0, ((value() - min()) / range) * 100));
  });

  const valueText = computed(() => {
    if (options.valueLabel != null) return options.valueLabel;
    const numbers = { value: value(), min: min(), max: max() };
    if (options.getValueLabel) return options.getValueLabel(numbers);
    const formatter = new Intl.NumberFormat(undefined, options.formatOptions ?? { style: 'percent' });
    return formatter.format(options.formatOptions ? value() : percentage.value / 100);
  });

  /** The `aria-*` attributes the progress bar / meter element carries. */
  const progressAttrs = computed(() => {
    const described = valueText.value;
    return {
      'aria-valuemin': min(),
      'aria-valuemax': max(),
      // An indeterminate bar has no current value
      'aria-valuenow': options.isIndeterminate ? undefined : value(),
      'aria-valuetext': options.isIndeterminate ? undefined : described,
      'aria-busy': options.isIndeterminate || undefined,
    };
  });

  return { percentage, valueText, progressAttrs };
}
