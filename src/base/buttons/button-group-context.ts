import { inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue';

/** The size a MeiButtonGroupItem inherits from its MeiButtonGroup. */
export const ButtonGroupContextKey: InjectionKey<Ref<'medium' | 'small'>> = Symbol('MeiButtonGroupContext');

export function provideButtonGroupSize(size: Ref<'medium' | 'small'>) {
  provide(ButtonGroupContextKey, size);
}

export function useButtonGroupSize(fallback: ComputedRef<'medium' | 'small'>) {
  return inject(ButtonGroupContextKey, fallback);
}
