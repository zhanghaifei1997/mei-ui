<script lang="ts">
/**
 * Ported from BoardUI `components/base/input/input.tsx` (`InputBase`, MIT).
 *
 * The styled field shell: the adornments around the editable `<input>`. Its
 * ring follows the field's state (hover / focus / disabled / invalid), read
 * from the surrounding MeiTextField.
 *
 *   <MeiTextField v-model="value">
 *     <MeiInputBase :leading-icon="RiSearchLine" placeholder="Search" />
 *   </MeiTextField>
 *
 * Attributes other than `class` land on the `<input>`; `class` styles the input.
 * Slots `leading-addon` / `trailing-addon` replace the icon slots with custom
 * content (a prefix, a toggle button).
 */
export interface InputBaseProps {
  /** Overrides the field's size. */
  size?: InputSize;
  leadingIcon?: IconComponent;
  trailingIcon?: IconComponent;
  /** Classes on the field shell. */
  fieldClassName?: string;
  /** Focus the input when it mounts. */
  autoFocus?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onMounted, ref, useAttrs, watch } from 'vue';
import { cx } from '@/utils/cx';
import { useHover } from '@/aria/hover';
import { useDirection } from '@/foundations/direction/direction';
import { useTextField } from '@/aria/field';
import type { IconComponent } from '@/icons/create-icon';
import { useInputContext } from './input-context';
import { inputFieldClassName, inputStyles } from './input-styles';
import type { InputSize } from './input-styles';

defineOptions({ name: 'MeiInputBase', inheritAttrs: false });

const props = defineProps<InputBaseProps>();
const slots = defineSlots<{ leadingAddon?: () => unknown; trailingAddon?: () => unknown }>();
const attrs = useAttrs();
const field = useTextField();
const inputContext = useInputContext();
const direction = useDirection();

const groupRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const { isHovered } = useHover(groupRef);

if (field) {
  watch(
    inputRef,
    (element) => {
      field?.setInputElement(element ?? null);
    },
    { immediate: true, flush: 'post' },
  );
}

onMounted(() => {
  if (props.autoFocus) inputRef.value?.focus();
});

const size = computed<InputSize>(() => props.size ?? inputContext.size.value);
const hasAddon = computed(() => Boolean(slots.leadingAddon));

const fieldClasses = computed(() =>
  cx(
    field
      ? inputFieldClassName(
          {
            isFocusWithin: field.isFocusWithin.value,
            isHovered: isHovered.value,
            isDisabled: field.isDisabled.value,
            isInvalid: field.isInvalid.value,
          },
          size.value,
          hasAddon.value,
        )
      : cx(inputStyles.field, hasAddon.value ? inputStyles.fieldWithAddonSize[size.value] : inputStyles.fieldSize[size.value]),
    inputContext.fieldClassName.value,
    props.fieldClassName,
  ),
);

/** Keys the field manages itself; a consumer's copies would clobber the wiring */
const MANAGED = new Set([
  'id',
  'aria-labelledby',
  'aria-label',
  'aria-describedby',
  'aria-invalid',
  'aria-required',
  'aria-disabled',
  'aria-readonly',
  'required',
]);

const inputClasses = computed(() =>
  cx(
    inputStyles.input,
    direction.value === 'rtl' ? 'pr-1 text-right' : 'pl-1 text-left',
    inputContext.inputClassName.value,
    attrs.class as string | undefined,
  ),
);

const inputAttrs = computed(() => {
  const rest: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (key === 'class' || MANAGED.has(key)) continue;
    rest[key] = value;
  }
  return field ? { ...field.inputAria.value, ...rest } : rest;
});

const onInput = (event: Event) => {
  field?.inputHandlers.onInput(event);
};
const onInvalid = () => {
  field?.inputHandlers.onInvalid();
};

defineExpose({ input: inputRef, group: groupRef });
</script>

<template>
  <div ref="groupRef" role="presentation" :class="fieldClasses">
    <div :class="inputStyles.content">
      <div :class="inputStyles.leftSection">
        <slot v-if="slots.leadingAddon" name="leadingAddon" />
        <component :is="props.leadingIcon" v-else-if="props.leadingIcon" :class="inputStyles.icon" aria-hidden="true" />
        <input
          ref="inputRef"
          v-bind="inputAttrs"
          :class="inputClasses"
          :value="field?.value.value ?? undefined"
          :disabled="field?.isDisabled.value || undefined"
          :readonly="field?.isReadOnly.value || undefined"
          @input="onInput"
          @invalid="onInvalid"
        />
      </div>
      <slot v-if="slots.trailingAddon" name="trailingAddon" />
      <component :is="props.trailingIcon" v-else-if="props.trailingIcon" :class="inputStyles.icon" aria-hidden="true" />
    </div>
  </div>
</template>
