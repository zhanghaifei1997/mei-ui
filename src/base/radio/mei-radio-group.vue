<script lang="ts">
/**
 * Ported from BoardUI `components/base/radio/radio.tsx` (`RadioGroup`, MIT).
 * Wraps a set of MeiRadio / MeiRadioCard: arrow-key navigation, single
 * selection and form value come from the native radios sharing one name.
 *
 *   <MeiRadioGroup v-model="plan" aria-label="方案">
 *     <MeiRadio value="starter">入门版</MeiRadio>
 *     <MeiRadio value="pro">专业版</MeiRadio>
 *   </MeiRadioGroup>
 */
export interface RadioGroupProps extends RadioGroupStateProps {
  onChange?: (value: string) => void;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { provideRadioGroup, type RadioGroupStateProps } from './radio-group';

defineOptions({ name: 'MeiRadioGroup' });

const props = defineProps<RadioGroupProps>();
const emit = defineEmits<{
  change: [value: string];
  'update:modelValue': [value: string];
  'update:value': [value: string];
}>();
const attrs = useAttrs();

provideRadioGroup(props, (value) => {
  emit('change', value);
  emit('update:modelValue', value);
  emit('update:value', value);
});

const classes = computed(() => cx('flex flex-col gap-2', attrs.class as string | undefined));
</script>

<template>
  <div role="radiogroup" v-bind="{ ...attrs, class: undefined }" :class="classes"><slot /></div>
</template>
