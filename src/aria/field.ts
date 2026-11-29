import {
  computed,
  inject,
  provide,
  ref,
  shallowRef,
  useId,
  type ComputedRef,
  type InjectionKey,
  type Ref,
  type ShallowRef,
  type WritableComputedRef,
} from 'vue';

/**
 * The field wiring React Aria's `TextField` gives Label, Input, Text and
 * FieldError for free: generated ids, label ↔ input ↔ hint association,
 * `aria-required` / `aria-invalid`, the shared value, and the validation state.
 * BoardUI's Input, Textarea, and every field built on Input's shell read from it.
 */
export interface TextFieldContextValue {
  /** Id of the editable element; the label's `for` points at it. */
  inputId: string;
  labelId: ShallowRef<string | undefined>;
  descriptionId: ShallowRef<string | undefined>;
  errorId: ShallowRef<string | undefined>;
  /** The field's value, controlled or not. */
  value: WritableComputedRef<string>;
  isInvalid: ComputedRef<boolean>;
  isRequired: ComputedRef<boolean>;
  isDisabled: ComputedRef<boolean>;
  isReadOnly: ComputedRef<boolean>;
  isFocusWithin: Ref<boolean>;
  validationBehavior: ComputedRef<'native' | 'aria'>;
  inputElement: ShallowRef<HTMLInputElement | HTMLTextAreaElement | null>;
  setInputElement: (element: HTMLInputElement | HTMLTextAreaElement | null) => void;
  /** Attributes the editable element must carry. Bind them with `v-bind`. */
  inputAria: ComputedRef<Record<string, unknown>>;
  /** Validation hooks bound by the editable element. */
  inputHandlers: {
    onInput: (event: Event) => void;
    onInvalid: () => void;
  };
  /** Bind these on the field root: they track focus-within and validate on the way out. */
  rootHandlers: {
    onFocusin: () => void;
    onFocusout: (event: FocusEvent) => void;
  };
}

export const TextFieldContextKey: InjectionKey<TextFieldContextValue> = Symbol('MeiTextFieldContext');

export interface TextFieldPropsLike {
  id?: string;
  /** `v-model`. Not set (undefined) keeps the field uncontrolled. */
  modelValue?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  isDisabled?: boolean;
  isReadOnly?: boolean;
  isRequired?: boolean;
  isInvalid?: boolean;
  validationState?: 'valid' | 'invalid';
  validate?: (value: string) => true | false | string | null | undefined;
  validationBehavior?: 'native' | 'aria';
}

/**
 * Build the field context from the field's props and hand it to the children.
 * `props` must be passed whole (it is Vue's reactive props object) so the
 * computed state follows prop changes; `attrs` carries the consumer's extra
 * `aria-*` attributes, which forward to the editable element.
 */
export function provideTextField(
  props: TextFieldPropsLike,
  attrs: Record<string, unknown>,
  onUpdate?: (value: string) => void,
): TextFieldContextValue {
  const inputId = props.id ?? (attrs.id as string | undefined) ?? useId();
  const labelId = shallowRef<string | undefined>();
  const descriptionId = shallowRef<string | undefined>();
  const errorId = shallowRef<string | undefined>();
  // The editable element: an `<input>`, or a `<textarea>` in a Textarea
  const inputElement = shallowRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const isFocusWithin = ref(false);
  const customInvalid = ref(false);
  const nativeInvalid = ref(false);
  const internal = ref(props.defaultValue ?? '');

  const value = computed({
    get: () => props.modelValue ?? internal.value,
    set: (next) => {
      internal.value = next;
      // Only `onUpdate` reports the edit: it emits the events, and an emitted
      // `change` already reaches the consumer's `onChange` / `@change`. Calling
      // `props.onChange` here as well would run the handler twice.
      onUpdate?.(next);
    },
  });

  const validationBehavior = computed(() => props.validationBehavior ?? 'native');
  const isDisabled = computed(() => props.isDisabled ?? false);
  const isReadOnly = computed(() => props.isReadOnly ?? false);
  const isRequired = computed(() => props.isRequired ?? false);
  const isInvalid = computed(() => {
    if (props.validationState) return props.validationState === 'invalid';
    if (props.isInvalid !== undefined) return props.isInvalid;
    return customInvalid.value || nativeInvalid.value;
  });

  const validate = () => {
    if (!props.validate) return;
    const result = props.validate(value.value);
    customInvalid.value = result === false || typeof result === 'string';
  };

  const aria = attrs;
  const describedBy = computed(() => {
    const ids = [descriptionId.value, isInvalid.value ? errorId.value : undefined].filter(Boolean);
    return ([aria['aria-describedby'] as string | undefined, ...ids].filter(Boolean).join(' ') || undefined);
  });

  const inputAria = computed<Record<string, unknown>>(() => ({
    id: inputId,
    'aria-labelledby': labelId.value ?? aria['aria-labelledby'],
    'aria-label': labelId.value ? undefined : aria['aria-label'],
    'aria-describedby': describedBy.value,
    'aria-invalid': isInvalid.value ? true : undefined,
    'aria-required': validationBehavior.value === 'native' ? undefined : isRequired.value || undefined,
    'aria-disabled': isDisabled.value || undefined,
    'aria-readonly': isReadOnly.value || undefined,
    // Under native validation the `required` attribute is what makes the form block
    required: validationBehavior.value === 'native' && isRequired.value ? true : undefined,
  }));

  const context: TextFieldContextValue = {
    inputId,
    labelId,
    descriptionId,
    errorId,
    value,
    isInvalid,
    isRequired,
    isDisabled,
    isReadOnly,
    isFocusWithin,
    validationBehavior,
    inputElement,
    setInputElement: (element) => {
      inputElement.value = element;
    },
    inputAria,
    inputHandlers: {
      onInput: (event) => {
        value.value = (event.target as HTMLInputElement).value;
        // Re-validate as the user types once the field has been marked invalid
        if (customInvalid.value || validationBehavior.value === 'aria') validate();
        if (nativeInvalid.value && inputElement.value?.validity.valid) nativeInvalid.value = false;
      },
      onInvalid: () => {
        nativeInvalid.value = true;
      },
    },
    rootHandlers: {
      onFocusin: () => {
        isFocusWithin.value = true;
      },
      onFocusout: (event) => {
        if (event.relatedTarget && (event.currentTarget as HTMLElement).contains(event.relatedTarget as Node)) return;
        isFocusWithin.value = false;
        validate();
      },
    },
  };
  provide(TextFieldContextKey, context);
  return context;
}

/** The surrounding field, or `null` outside a `MeiTextField`. */
export function useTextField(): TextFieldContextValue | null {
  return inject(TextFieldContextKey, null);
}
