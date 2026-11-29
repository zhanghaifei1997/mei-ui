import { computed, ref, type WritableComputedRef } from 'vue';

/**
 * Controlled / uncontrolled state, following React Aria's convention: a prop
 * that is not `undefined` makes the component controlled, otherwise the
 * component keeps its own copy seeded from the default prop.
 *
 *   const isSelected = useControllable(
 *     () => props.isSelected,
 *     () => props.defaultSelected ?? false,
 *     (value) => emit('change', value),
 *   );
 */
export function useControllable<T>(
  value: () => T | undefined,
  defaultValue: () => T,
  onChange?: (value: T) => void,
): WritableComputedRef<T> {
  const internal = ref(defaultValue()) as { value: T };
  return computed({
    get: () => {
      const controlled = value();
      return controlled !== undefined ? controlled : internal.value;
    },
    set: (next) => {
      internal.value = next;
      onChange?.(next);
    },
  });
}
