import { computed, ref, shallowRef, watchEffect } from 'vue';
import { useControllable } from './controllable';
import { useFocusRing } from './focus';
import { useHover } from './hover';

/**
 * The state behind React Aria's Checkbox and Switch, rebuilt on a native,
 * visually hidden `<input type="checkbox">`. The browser supplies Space to
 * toggle, form submission, `required`, and label association (the control's
 * root is the `<label>` that wraps the input); this adds the controlled /
 * uncontrolled value, indeterminate, read-only, and the render state the
 * glyphs are styled from.
 *
 * Usage inside a control's `<script setup>`:
 *
 *   const toggle = useToggle({ isSelected: () => props.isSelected, … });
 *   <label ref="toggle.root">
 *     <input ref="toggle.input" type="checkbox" class="sr-only" v-bind="toggle.inputAttrs" />
 *     <slot :is-selected="toggle.state.isSelected" :is-focus-visible="toggle.state.isFocusVisible" />
 *   </label>
 */
export interface ToggleOptions {
  isSelected?: () => boolean | undefined;
  defaultSelected?: () => boolean;
  isIndeterminate?: () => boolean | undefined;
  isDisabled?: () => boolean | undefined;
  isReadOnly?: () => boolean | undefined;
  isRequired?: () => boolean | undefined;
  /** Called with the next value whenever the user toggles. */
  onChange?: (isSelected: boolean) => void;
}

export interface ToggleState {
  isSelected: boolean;
  isIndeterminate: boolean;
  isReadOnly: boolean;
  isDisabled: boolean;
  isFocusVisible: boolean;
  isHovered: boolean;
  isPressed: boolean;
}

/** Props shared by MeiCheckbox, MeiSwitch and their cards. */
export interface ToggleProps {
  /** Controlled value (`v-model` also works through `modelValue`). */
  isSelected?: boolean;
  /** Alias of `isSelected` for `v-model`. */
  modelValue?: boolean;
  defaultSelected?: boolean;
  isIndeterminate?: boolean;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  /** The value submitted with a form. Default `on`. */
  value?: string;
  name?: string;
}

/**
 * Prop defaults for the toggle controls. Vue casts an absent Boolean prop to
 * `false`, which would make every control look "controlled as false"; the
 * value props therefore default to `undefined` so uncontrolled really is.
 */
export const TOGGLE_DEFAULTS = {
  isSelected: undefined,
  modelValue: undefined,
  defaultSelected: undefined,
  isIndeterminate: false,
  isDisabled: false,
  isReadOnly: false,
  isRequired: false,
} as const;

export function useToggle(options: ToggleOptions) {
  const root = shallowRef<HTMLElement | null>(null);
  const input = shallowRef<HTMLInputElement | null>(null);

  const isSelected = useControllable<boolean>(
    () => options.isSelected?.(),
    () => options.defaultSelected?.() ?? false,
    options.onChange,
  );

  const { isFocusVisible } = useFocusRing(input, { within: false });
  const { isHovered } = useHover(root);
  const isPressed = ref(false);

  const disabled = () => options.isDisabled?.() ?? false;
  const readOnly = () => options.isReadOnly?.() ?? false;

  // `indeterminate` is a DOM property, not an attribute
  watchEffect(() => {
    if (input.value) input.value.indeterminate = Boolean(options.isIndeterminate?.());
  });

  // A controlled value the consumer did not change snaps the box back
  watchEffect(() => {
    if (input.value && input.value.checked !== isSelected.value) input.value.checked = isSelected.value;
  });

  const inputAttrs = computed(() => ({
    type: 'checkbox' as const,
    checked: isSelected.value,
    disabled: disabled() || undefined,
    'aria-readonly': readOnly() || undefined,
    'aria-required': options.isRequired?.() || undefined,
    onChange: (event: Event) => {
      isSelected.value = (event.target as HTMLInputElement).checked;
    },
    // A read-only control keeps its value: the native toggle is cancelled
    onClick: (event: MouseEvent) => {
      if (readOnly()) event.preventDefault();
    },
    onKeydown: (event: KeyboardEvent) => {
      if (readOnly() && (event.key === ' ' || event.key === 'Enter')) event.preventDefault();
    },
    onPointerdown: () => {
      if (!disabled()) isPressed.value = true;
    },
    onPointerup: () => {
      isPressed.value = false;
    },
    onPointercancel: () => {
      isPressed.value = false;
    },
  }));

  // Getters keep reads inside the slot reactive
  const state: ToggleState = {
    get isSelected() {
      return isSelected.value;
    },
    get isIndeterminate() {
      return Boolean(options.isIndeterminate?.());
    },
    get isReadOnly() {
      return readOnly();
    },
    get isDisabled() {
      return disabled();
    },
    get isFocusVisible() {
      return isFocusVisible.value;
    },
    get isHovered() {
      return isHovered.value;
    },
    get isPressed() {
      return isPressed.value;
    },
  };

  return { root, input, isSelected, isFocusVisible, isHovered, isPressed, inputAttrs, state };
}
