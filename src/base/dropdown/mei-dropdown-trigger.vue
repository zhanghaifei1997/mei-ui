<script lang="ts">
/**
 * Ported from BoardUI `components/base/dropdown/dropdown.tsx` (`DropdownTrigger`, MIT).
 * The button that opens the menu. Style it entirely through `class`; the
 * surrounding MeiDropdown supplies the open behaviour and the `aria-*` wiring.
 *
 *   <MeiDropdownTrigger :is-disabled="nothingToActOn">…</MeiDropdownTrigger>
 */
export interface DropdownTriggerProps {
  /** Disables the button, as React Aria's `isDisabled` does on its `Button`. */
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiDropdownTrigger' });

const props = defineProps<DropdownTriggerProps>();
const attrs = useAttrs();
const classes = computed(() =>
  cx('cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring', attrs.class as string | undefined),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <button v-bind="{ type: 'button', ...restAttrs }" :class="classes" :disabled="props.isDisabled || undefined"><slot /></button>
</template>
