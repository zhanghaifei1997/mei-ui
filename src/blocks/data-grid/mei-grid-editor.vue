<script setup lang="ts" generic="T extends object">
/**
 * Ported from BoardUI 'components/application/data-grid/data-grid.tsx' (`GridEditor`, MIT).
 * The in-cell editor: a text / number field that commits on Enter, Tab or
 * blur (Enter and Tab also move the active cell), or a select for enum
 * columns. Escape cancels. Internal to MeiDataGrid.
 */
import { computed, ref, watch } from 'vue';
import MeiInput from '@/base/input/mei-input.vue';
import MeiSelect from '@/base/select/mei-select.vue';
import MeiSelectItem from '@/base/select/mei-select-item.vue';
import type { DataGridColumn } from './data-grid-types';

defineOptions({ name: 'MeiGridEditor' });

const props = withDefaults(
  defineProps<{
    column: DataGridColumn<T>;
    row: T;
    autoFocus?: boolean;
    onCommit: (value: string, move?: number) => boolean;
    onCancel: () => void;
  }>(),
  { autoFocus: true },
);

const currentValue = computed(() => String((props.row as Record<string, unknown>)[props.column.key] ?? ''));
const value = ref(currentValue.value);
const inputRef = ref<InstanceType<typeof MeiInput> | null>(null);

// Enter, Tab and blur all end the edit; whichever comes first commits, the rest are ignored
let finished = false;

watch(
  () => props.autoFocus,
  (autoFocus) => {
    if (!autoFocus) return;
    inputRef.value?.input?.focus();
    inputRef.value?.input?.select();
  },
  { immediate: true, flush: 'post' },
);

function finish(move?: number) {
  if (props.column.type === 'select') {
    props.onCommit(currentValue.value, move);
    return;
  }
  if (finished) return;
  finished = props.onCommit(value.value, move);
}

function keyDown(event: KeyboardEvent) {
  // The grid's own key handler must not see the editor's keys
  event.stopPropagation();
  if (event.key === 'Escape') {
    event.preventDefault();
    finished = true;
    props.onCancel();
  } else if (event.key === 'Enter' && props.column.type !== 'select') {
    event.preventDefault();
    finish(event.shiftKey ? -1 : 1);
  } else if (event.key === 'Tab') {
    event.preventDefault();
    finish(event.shiftKey ? -2 : 2);
  }
}

const onSelect = (key: unknown) => {
  if (key === null || key === undefined) return;
  finished = true;
  props.onCommit(String(key));
};
</script>

<template>
  <!-- The editor swallows pointer presses so a click inside it does not move the selection -->
  <div class="h-full w-full" @keydown="keyDown" @pointerdown.stop>
    <MeiSelect
      v-if="props.column.type === 'select'"
      :aria-label="`编辑${props.column.header}`"
      :model-value="currentValue"
      size="sm"
      class="h-full"
      popover-class-name="p-1"
      trigger-class-name="h-full rounded-none border-0 bg-transparent px-2.5 text-body-regular shadow-none hover:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0"
      @update:model-value="onSelect"
    >
      <MeiSelectItem v-for="option in props.column.options ?? []" :key="option" :id="option" class="text-body-regular">{{ option }}</MeiSelectItem>
    </MeiSelect>
    <MeiInput
      v-else
      ref="inputRef"
      :aria-label="`编辑${props.column.header}`"
      :model-value="value"
      :type="props.column.type === 'number' ? 'number' : 'text'"
      class="h-full"
      field-class-name="h-full rounded-none bg-transparent px-1.5 ring-0"
      @update:model-value="value = $event"
      @blur="finish()"
    />
  </div>
</template>
