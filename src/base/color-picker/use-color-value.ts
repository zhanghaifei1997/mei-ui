import { computed, shallowRef } from 'vue';

/**
 * Ported from BoardUI `components/base/color-picker/color-picker.tsx` (MIT).
 *
 * The colour value MeiColorPicker and MeiColorWell share: controlled through
 * `modelValue` (or React Aria's `value`), otherwise kept internally. It never
 * is empty — an unpicked colour starts from `DEFAULT_COLOR` — because every
 * Reka colour primitive needs a colour to draw.
 */
export const DEFAULT_COLOR = '#3b82f6';

export interface ColorValuePropsLike {
  modelValue?: string | null;
  value?: string | null;
  defaultValue?: string;
}

export function useColorValue(props: ColorValuePropsLike, onChange: (next: string) => void) {
  const internal = shallowRef<string>(props.defaultValue ?? DEFAULT_COLOR);
  const value = computed<string>(() => {
    const controlled = props.modelValue !== undefined ? props.modelValue : props.value;
    return controlled === undefined || controlled === null ? internal.value : controlled;
  });
  const setValue = (next: unknown) => {
    if (typeof next !== 'string' || next.length === 0) return;
    internal.value = next;
    onChange(next);
  };
  return { value, setValue };
}
