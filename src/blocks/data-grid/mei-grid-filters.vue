<script lang="ts">
/**
 * Ported from BoardUI 'components/application/data-grid/data-grid.tsx' (`GridFilters`, MIT).
 * The Filter menu: a segmented control picks the column, a search narrows its
 * values, and the list below offers "全部" plus one exact-value row each.
 * Internal to MeiDataGrid.
 */
import type { DataGridColumn } from './data-grid-types';
</script>

<script setup lang="ts" generic="T extends object">
import { computed, ref } from 'vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiInput from '@/base/input/mei-input.vue';
import MeiSegmentedControl from '@/base/segmented-control/mei-segmented-control.vue';
import MeiSegmentedControlItem from '@/base/segmented-control/mei-segmented-control-item.vue';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { RiCheckLine, RiSearchLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import { COMPACT_MENU_ITEM, NEUTRAL_BUTTON } from './data-grid-styles';
import MeiGridScrollFade from './mei-grid-scroll-fade.vue';

defineOptions({ name: 'MeiGridFilters' });

const props = defineProps<{
  columns: readonly DataGridColumn<T>[];
  options: Record<string, readonly string[]>;
  filters: Record<string, string>;
}>();
const emit = defineEmits<{ change: [filters: Record<string, string>] }>();

const columnKey = ref<string | undefined>(props.columns[0]?.key);
const search = ref('');
const scrollTop = ref(0);
const scrollRef = ref<HTMLElement | null>(null);

const column = computed(() => props.columns.find((item) => item.key === columnKey.value) ?? props.columns[0]);

function changeFilter(value?: string) {
  const target = column.value;
  if (!target) return;
  const next = { ...props.filters };
  if (value === undefined) delete next[target.key];
  else next[target.key] = value;
  emit('change', next);
}

const selectColumn = (key: ListKey) => {
  if (key === undefined || key === null || key === '') return;
  columnKey.value = String(key);
  search.value = '';
  scrollTop.value = 0;
  if (scrollRef.value) scrollRef.value.scrollTop = 0;
};

const onSearch = (value: string) => {
  search.value = value;
  if (scrollRef.value) scrollRef.value.scrollTop = 0;
  scrollTop.value = 0;
};

const filteredOptions = computed(() => {
  const target = column.value;
  if (!target) return [];
  const needle = search.value.toLowerCase();
  return (props.options[target.key] ?? []).filter((option) => option.toLowerCase().includes(needle));
});
const hasFilters = computed(() => Object.keys(props.filters).length > 0);
</script>

<template>
  <div class="flex flex-col gap-2">
    <template v-if="column">
      <MeiSegmentedControl :model-value="column.key" aria-label="筛选列" class="w-full flex-wrap" @update:model-value="selectColumn">
        <MeiSegmentedControlItem v-for="item in props.columns" :key="item.key" :id="item.key" class="flex-1 gap-1.5">
          {{ item.header }}
          <span v-if="props.filters[item.key] !== undefined" aria-label="已筛选" class="size-1.5 rounded-full bg-accent-500" />
        </MeiSegmentedControlItem>
      </MeiSegmentedControl>

      <MeiInput
        :model-value="search"
        :aria-label="`搜索${column.header}的筛选值`"
        :placeholder="`搜索${column.header}`"
        :leading-icon="RiSearchLine"
        size="small"
        class="px-1"
        field-class-name="bg-background-secondary-default"
        @update:model-value="onSearch"
      />

      <div class="relative">
        <div
          ref="scrollRef"
          :aria-label="`${column.header}的筛选值`"
          class="flex max-h-64 flex-col gap-0.5 overflow-y-auto [scrollbar-width:thin]"
          @scroll="scrollTop = ($event.target as HTMLElement).scrollTop"
        >
          <MeiDropdownItem :class="COMPACT_MENU_ITEM" :selected="props.filters[column.key] === undefined" @select="changeFilter()">
            <span class="flex-1">全部</span>
            <RiCheckLine v-if="props.filters[column.key] === undefined" class="size-4" aria-hidden="true" />
          </MeiDropdownItem>
          <MeiDropdownItem
            v-for="option in filteredOptions"
            :key="option"
            :class="COMPACT_MENU_ITEM"
            :selected="props.filters[column.key] === option"
            @select="changeFilter(option)"
          >
            <span class="min-w-0 flex-1 truncate">{{ option || '空值' }}</span>
            <RiCheckLine v-if="props.filters[column.key] === option" class="size-4 shrink-0" aria-hidden="true" />
          </MeiDropdownItem>
        </div>
        <MeiGridScrollFade :scroll-top="scrollTop" />
      </div>
    </template>
    <p v-else class="p-2 text-body-2-regular text-text-secondary">暂无可筛选的列，请先把列设为可筛选。</p>

    <div v-if="hasFilters" class="border-t border-separator-border pt-1">
      <MeiButton variant="ghost" size="small" :class="cx(NEUTRAL_BUTTON, 'w-full')" @click="emit('change', {})">清除筛选</MeiButton>
    </div>
  </div>
</template>
