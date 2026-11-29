import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';
import type { InputSize } from './input-styles';

/**
 * Ported from BoardUI `components/base/input/input.tsx` (`TextFieldContext`, MIT).
 *
 * Shared by every field that wants Input's shell: Textarea reads the same size
 * and class overrides out of it, so a composed form stays consistent.
 */
export interface InputContextValue {
  size: ComputedRef<InputSize>;
  fieldClassName: ComputedRef<string | undefined>;
  inputClassName: ComputedRef<string | undefined>;
}

export const InputContextKey: InjectionKey<InputContextValue> = Symbol('MeiInputContext');

export function provideInputContext(value: InputContextValue) {
  provide(InputContextKey, value);
}

export function useInputContext(): InputContextValue {
  return inject(InputContextKey, null) ?? DEFAULT_INPUT_CONTEXT;
}

const DEFAULT_INPUT_CONTEXT: InputContextValue = {
  size: computed(() => 'medium'),
  fieldClassName: computed(() => undefined),
  inputClassName: computed(() => undefined),
};
