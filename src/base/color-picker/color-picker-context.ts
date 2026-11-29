import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';

/**
 * Ported from BoardUI `components/base/color-picker/color-picker.tsx` (MIT).
 *
 * The colour the editor's controls share. React Aria's `ColorPicker` is a
 * context every control binds to; Reka's colour primitives each hold their own
 * value, so MeiColorPicker / MeiColorWell keep one value and drive all of
 * them from it.
 */
export interface ColorEditorContextValue {
  /** The colour, as a CSS colour string (hex). Never empty: it starts from a default. */
  value: ComputedRef<string>;
  /** Takes what a Reka colour primitive reports; anything but a string is ignored. */
  setValue: (next: unknown) => void;
}

export const ColorEditorContextKey: InjectionKey<ColorEditorContextValue> = Symbol('MeiColorEditor');

export function provideColorEditor(context: ColorEditorContextValue) {
  provide(ColorEditorContextKey, context);
}

export function useColorEditor(): ColorEditorContextValue {
  const context = inject(ColorEditorContextKey, null);
  if (!context) throw new Error('MeiColorEditor must be inside a MeiColorPicker or MeiColorWell');
  return context;
}
