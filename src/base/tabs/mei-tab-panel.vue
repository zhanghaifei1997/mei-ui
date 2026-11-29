<script lang="ts">
/**
 * Ported from BoardUI `components/base/tabs/tabs.tsx` (`TabPanel`, MIT).
 * The panel of a tab: shown while its value is the selected one.
 *
 *   <MeiTabPanel value="components">…</MeiTabPanel>
 */
export interface TabPanelProps {
  /** The tab this panel belongs to. */
  value?: ListKey;
  /** React Aria spelling of `value`. */
  id?: ListKey;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { TabsContent } from 'reka-ui';
import { cx } from '@/utils/cx';
import type { ListKey } from '@/aria/listbox/list-navigation';

defineOptions({ name: 'MeiTabPanel', inheritAttrs: false });

const props = defineProps<TabPanelProps>();
const attrs = useAttrs();

const key = computed<ListKey | undefined>(() => props.value ?? props.id);
const classes = computed(() =>
  cx('outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-border-focus-ring', attrs.class as string | undefined),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <TabsContent v-bind="restAttrs" :value="(key as string | number)" :class="classes"><slot /></TabsContent>
</template>
