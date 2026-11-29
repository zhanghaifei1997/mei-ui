<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-profile.tsx' (`SavableInput`, MIT).
 * Design-system Input that commits on Enter / blur: Enter just blurs the
 * field, and blur fires `saved` only when the value actually changed since
 * the last commit — so clicking in and out without typing stays silent.
 *
 * Every other attribute (`type`, `leading-icon`, `aria-label`…) is passed on
 * to MeiInput.
 *
 *   <MeiSavableInput initial-value="Ada" aria-label="First name" @saved="showToast" />
 */
export interface SavableInputProps {
  initialValue: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import MeiInput from '@/base/input/mei-input.vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiSavableInput', inheritAttrs: false });

const props = defineProps<SavableInputProps>();
const emit = defineEmits<{ saved: [] }>();
const attrs = useAttrs();

const value = ref(props.initialValue);
let committed = props.initialValue;

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter') (event.target as HTMLElement).blur();
};

const onBlur = () => {
  if (value.value !== committed) {
    committed = value.value;
    emit('saved');
  }
};

const classes = computed(() => cx('w-[202px] shrink-0', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <MeiInput
    v-bind="restAttrs"
    :model-value="value"
    size="small"
    :class="classes"
    @update:model-value="value = $event"
    @keydown="onKeydown"
    @blur="onBlur"
  />
</template>
