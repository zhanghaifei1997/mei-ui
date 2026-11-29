<script lang="ts">
/**
 * Ported from BoardUI `components/base/date-picker/shared.tsx` (`DateChipInput`, MIT).
 * One editable "YYYY/MM/DD" chip. Keeps its own draft text while typing so the
 * field doesn't reformat on every keystroke; commits on blur/Enter, reverting
 * to the last valid value if the text doesn't parse.
 *
 *   <MeiDateChipInput :date="date" label="日期" @commit="setDate" />
 */
export interface DateChipInputProps {
  date: CalendarDate;
  label: string;
}
</script>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { CalendarDate } from '@internationalized/date';
import { formatChipDate, parseChipDate } from './date-picker-styles';

defineOptions({ name: 'MeiDateChipInput' });

const props = defineProps<DateChipInputProps>();
const emit = defineEmits<{ commit: [date: CalendarDate] }>();

const formatted = () => formatChipDate(props.date);
const text = ref(formatted());
watch(() => props.date, () => (text.value = formatted()));

const commit = () => {
  const parsed = parseChipDate(text.value);
  if (parsed) emit('commit', parsed);
  else text.value = formatted();
};
const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter') (event.currentTarget as HTMLElement).blur();
  if (event.key === 'Escape') text.value = formatted();
};
</script>

<template>
  <input
    v-model="text"
    type="text"
    dir="ltr"
    inputmode="numeric"
    :aria-label="props.label"
    class="w-[104px] rounded-2lg border border-border-button-default bg-background-primary-default px-2 py-2 text-body-medium text-text-primary shadow-xs outline-none transition-colors duration-100 ease-out focus-visible:border-border-button-active"
    @blur="commit"
    @keydown="onKeydown"
  />
</template>
