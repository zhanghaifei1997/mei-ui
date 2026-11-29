import { computed, inject, provide, useId, type ComputedRef, type InjectionKey, type WritableComputedRef } from 'vue';
import { useControllable } from '@/aria/controllable';

/**
 * Shared state of a MeiRadioGroup and its radios: the selected value, the
 * form `name` that lets the browser's arrow keys move between the options,
 * and the disabled / read-only flags the options inherit.
 */
export interface RadioGroupContextValue {
  name: string;
  value: WritableComputedRef<string>;
  isDisabled: ComputedRef<boolean>;
  isReadOnly: ComputedRef<boolean>;
}

export const RadioGroupContextKey: InjectionKey<RadioGroupContextValue> = Symbol('MeiRadioGroupContext');

export interface RadioGroupStateProps {
  /** Controlled value (`v-model`). */
  modelValue?: string;
  /** React Aria spelling of the controlled value. */
  value?: string;
  defaultValue?: string;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  name?: string;
}

export function provideRadioGroup(
  props: RadioGroupStateProps,
  onChange: (value: string) => void,
): RadioGroupContextValue {
  const name = props.name ?? useId();
  const value = useControllable<string>(
    () => props.value ?? props.modelValue,
    () => props.defaultValue ?? '',
    onChange,
  );
  const context: RadioGroupContextValue = {
    name,
    value,
    isDisabled: computed(() => props.isDisabled ?? false),
    isReadOnly: computed(() => props.isReadOnly ?? false),
  };
  provide(RadioGroupContextKey, context);
  return context;
}

/** The surrounding radio group. Radios must live inside a MeiRadioGroup. */
export function useRadioGroup(): RadioGroupContextValue | null {
  return inject(RadioGroupContextKey, null);
}
