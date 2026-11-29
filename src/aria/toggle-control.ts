import { computed } from 'vue';
import { useToggle, type ToggleProps } from './toggle';

export interface ToggleEmits {
  (event: 'change', isSelected: boolean): void;
  (event: 'update:modelValue', isSelected: boolean): void;
  (event: 'update:isSelected', isSelected: boolean): void;
}

/** Splits a control's fall-through attributes: `class` / `style` stay on the root, the rest go to the input. */
export function splitControlAttrs(attrs: Record<string, unknown>) {
  const rootAttrs = computed(() => ({
    class: attrs.class as string | undefined,
    style: attrs.style as string | undefined,
  }));
  const inputAttrs = computed(() => {
    const rest: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(attrs)) {
      if (key !== 'class' && key !== 'style') rest[key] = value;
    }
    return rest;
  });
  return { rootAttrs, inputAttrs };
}

/**
 * Wires a toggle control's props and emits to `useToggle`. `isSelected` and
 * `modelValue` are the same controlled value under two names, so both
 * `v-model` and React Aria's `isSelected` / `onChange` spellings work.
 */
export function useToggleControl(props: ToggleProps, emit: ToggleEmits) {
  return useToggle({
    isSelected: () => props.isSelected ?? props.modelValue,
    defaultSelected: () => props.defaultSelected ?? false,
    isIndeterminate: () => props.isIndeterminate,
    isDisabled: () => props.isDisabled,
    isReadOnly: () => props.isReadOnly,
    isRequired: () => props.isRequired,
    onChange: (isSelected) => {
      emit('change', isSelected);
      emit('update:modelValue', isSelected);
      emit('update:isSelected', isSelected);
    },
  });
}
