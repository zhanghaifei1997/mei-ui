<script lang="ts">
/**
 * Ported from BoardUI `components/base/segmented-control/segmented-control.tsx` (`SegmentedControlItem`, MIT).
 * One segment of a MeiSegmentedControl. Its id is the control's value when selected.
 *
 *   <MeiSegmentedControlItem id="weekly">每周</MeiSegmentedControlItem>
 */
export interface SegmentedControlItemProps {
  id: ListKey;
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { ToggleGroupItem } from 'reka-ui';
import { cx } from '@/utils/cx';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { useSegmentedControl } from './segmented-control-context';

defineOptions({ name: 'MeiSegmentedControlItem', inheritAttrs: false });

const props = withDefaults(defineProps<SegmentedControlItemProps>(), { isDisabled: false });
const attrs = useAttrs();
const group = useSegmentedControl();

const classes = computed(() =>
  cx(
    'relative z-10 inline-flex cursor-pointer items-center justify-center rounded-md px-2.5 py-1 text-center whitespace-nowrap',
    'transition-colors duration-200 ease',
    'outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    'data-[state=on]:text-body-medium data-[state=on]:text-text-primary',
    'data-[state=off]:text-body-regular data-[state=off]:text-text-secondary data-[state=off]:hover:text-text-primary',
    'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
    attrs.class as string | undefined,
  ),
);
// Inside the control the item is a radio (see MeiSegmentedControl); on its own
// it stays Reka's pressed button. `aria-pressed: undefined` drops the attribute
// Reka sets, as React Aria does.
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  if (!group) return rest;
  return { ...rest, role: 'radio', 'aria-checked': group.selected.value === props.id, 'aria-pressed': undefined };
});
</script>

<template>
  <ToggleGroupItem v-bind="restAttrs" :value="props.id" :disabled="props.isDisabled" :class="classes"><slot /></ToggleGroupItem>
</template>
