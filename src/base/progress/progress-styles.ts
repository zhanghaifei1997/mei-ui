/**
 * Ported from BoardUI `components/base/progress/progress.tsx` (MIT).
 *
 * Progress — how far along a task is: an upload, an import, an onboarding
 * checklist, announced with its label and value.
 *
 *   <MeiProgressBar label="Uploading Q3-report.pdf" :value="64" />
 *   <MeiProgressBar label="Preparing export" is-indeterminate />
 *   <MeiProgressCircle :value="64" aria-label="Upload" />
 *
 * The bar is the agent limits card's rounded rail with an accent fill, on
 * File Upload's track colour. The fill moves by translate rather than width,
 * so it eases to each new value on the compositor (500ms, the card's ease-out).
 *
 * Indeterminate, a band of light sweeps the track, drawn like Spinner and
 * Composer Loader: a crisp core with a rounded head, a tight glow and a wide
 * bloom that bleed a few pixels past the rail, the soft layers pulled back so
 * the sharp head leads. It runs right to left in RTL. The ring's
 * indeterminate state is Spinner's orbiting light. Reduced motion slows the
 * sweep rather than stopping it.
 */
import { sortCx } from '@/utils/cx';

export type ProgressSize = 'sm' | 'md' | 'lg';

const EASE = 'ease-[cubic-bezier(0.22,1,0.36,1)]';

export const progressStyles = sortCx({
  track: {
    sm: 'h-1',
    md: 'h-1.5',
    lg: 'h-2',
  },
  ring: {
    sm: { box: 16, line: 2, spinner: 'sm' },
    md: { box: 24, line: 2.5, spinner: 'lg' },
    lg: { box: 32, line: 3, spinner: 'xl' },
  },
});

export const PROGRESS_EASE = EASE;

/** Props shared by MeiProgressBar and MeiProgressCircle (React Aria's `ProgressBarProps` value side). */
export interface ProgressValueProps {
  value?: number | null;
  minValue?: number;
  maxValue?: number;
  /** A fixed text for the value, e.g. "3 of 10 files". */
  valueLabel?: string;
  /** Format the number yourself, e.g. with a unit. */
  getValueLabel?: (values: { value: number; min: number; max: number }) => string;
  /** `Intl.NumberFormatOptions` for the value; defaults to a percentage. */
  formatOptions?: Intl.NumberFormatOptions;
  isIndeterminate?: boolean;
}
