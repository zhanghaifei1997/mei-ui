/**
 * Props every field shares, named as React Aria names them so BoardUI's docs
 * carry over unchanged. `v-model` is the Vue-native replacement of `value` /
 * `onChange`.
 */
export interface FieldProps {
  /** `v-model`. Not set (undefined) keeps the field uncontrolled. */
  modelValue?: string;
  defaultValue?: string;
  /** Called on every edit with the next value. */
  onChange?: (value: string) => void;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  /** Mark the field invalid. Controlled: wins over native and custom validation. */
  isInvalid?: boolean;
  /** Legacy alias of `isInvalid`. */
  validationState?: 'valid' | 'invalid';
  /** Custom validation: `true` = valid, `false` or a message = invalid. */
  validate?: (value: string) => true | false | string | null | undefined;
  /**
   * `native` (default): the `required` attribute stays on the input so the
   * browser blocks a form submit. `aria`: no native constraint validation;
   * the app decides when to submit.
   */
  validationBehavior?: 'native' | 'aria';
  name?: string;
  autoFocus?: boolean;
}

/**
 * Prop defaults for fields. `isInvalid` defaults to `undefined` rather than
 * Vue's usual Boolean `false`: it marks the prop as uncontrolled, so native and
 * custom validation can decide the invalid state.
 */
export const FIELD_DEFAULTS = {
  isInvalid: undefined,
  isDisabled: false,
  isReadOnly: false,
  isRequired: false,
  validationBehavior: 'native',
} as const;
