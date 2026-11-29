<script lang="ts">
/**
 * Ported from BoardUI `components/base/tabs/tabs.tsx` (`Tabs`, MIT).
 *
 * The root of a MeiTabList / MeiTab / MeiTabPanel set. It owns the selection:
 * `v-model` (or React Aria's `selectedKey` / `defaultSelectedKey`) is the
 * selected tab's value, `@change` reports every change.
 *
 *   <MeiTabs default-value="components">
 *     <MeiTabList aria-label="分区">
 *       <MeiTab value="components" :count="48">组件</MeiTab>
 *     </MeiTabList>
 *     <MeiTabPanel value="components">…</MeiTabPanel>
 *   </MeiTabs>
 */
export interface TabsProps {
  /** Controlled selected value (`v-model`). */
  modelValue?: ListKey;
  /** React Aria spelling of the controlled value. */
  selectedKey?: ListKey;
  defaultValue?: ListKey;
  /** React Aria spelling of `defaultValue`. */
  defaultSelectedKey?: ListKey;
  orientation?: 'horizontal' | 'vertical';
  /** `automatic` (default) selects a tab as soon as an arrow key focuses it; `manual` waits for Enter or Space. */
  activationMode?: 'automatic' | 'manual';
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import { TabsRoot } from 'reka-ui';
import { cx } from '@/utils/cx';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { provideTabs } from './tabs-context';

defineOptions({ name: 'MeiTabs', inheritAttrs: false });

const props = withDefaults(defineProps<TabsProps>(), {
  modelValue: undefined,
  selectedKey: undefined,
  defaultValue: undefined,
  defaultSelectedKey: undefined,
  orientation: 'horizontal',
  activationMode: 'automatic',
});
const emit = defineEmits<{
  'update:modelValue': [value: ListKey];
  change: [value: ListKey];
}>();
const attrs = useAttrs();

// Reka is controlled only when the consumer is; `inner` mirrors Reka's own
// state so the tabs can tell which of them is selected.
const inner = ref<ListKey | undefined>(props.defaultValue ?? props.defaultSelectedKey);
const selected = computed<ListKey | undefined>(() => props.modelValue ?? props.selectedKey ?? inner.value);
provideTabs({ selected });

const onUpdate = (value: unknown) => {
  const key = value as ListKey;
  inner.value = key;
  emit('update:modelValue', key);
  emit('change', key);
};

const classes = computed(() =>
  cx('flex w-full flex-col gap-4', props.orientation === 'vertical' && 'flex-row', attrs.class as string | undefined),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <TabsRoot
    v-bind="restAttrs"
    :model-value="props.modelValue ?? props.selectedKey"
    :default-value="props.defaultValue ?? props.defaultSelectedKey"
    :orientation="props.orientation"
    :activation-mode="props.activationMode"
    :class="classes"
    @update:model-value="onUpdate"
  >
    <slot />
  </TabsRoot>
</template>
