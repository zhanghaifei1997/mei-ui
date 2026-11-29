<script lang="ts">
/**
 * Ported from BoardUI `components/application/app-shell/components-catalog.tsx` (`CatalogTierFilter`, MIT).
 *
 * The 移植 / 原创 pills over the catalogue; the page owns the state (`v-model`).
 *
 *   <MeiCatalogTierFilter v-model="tier" />
 */
import type { CatalogFilter } from './starter-catalog';

export interface CatalogTierFilterProps {
  /** Controlled filter (`v-model`). Default "all". */
  modelValue?: CatalogFilter;
  defaultValue?: CatalogFilter;
}
</script>

<script setup lang="ts">
import { useControllable } from '@/aria/controllable';
import MeiSegmentedControl from '@/base/segmented-control/mei-segmented-control.vue';
import MeiSegmentedControlItem from '@/base/segmented-control/mei-segmented-control-item.vue';

defineOptions({ name: 'MeiCatalogTierFilter' });

const props = withDefaults(defineProps<CatalogTierFilterProps>(), { modelValue: undefined, defaultValue: undefined });
const emit = defineEmits<{ 'update:modelValue': [filter: CatalogFilter]; change: [filter: CatalogFilter] }>();

const tier = useControllable<CatalogFilter>(
  () => props.modelValue,
  () => 'all',
  (value) => {
    emit('update:modelValue', value);
    emit('change', value);
  },
);
</script>

<template>
  <MeiSegmentedControl v-model="tier" aria-label="筛选">
    <MeiSegmentedControlItem id="all">全部</MeiSegmentedControlItem>
    <MeiSegmentedControlItem id="free">移植</MeiSegmentedControlItem>
    <MeiSegmentedControlItem id="pro">原创</MeiSegmentedControlItem>
  </MeiSegmentedControl>
</template>
