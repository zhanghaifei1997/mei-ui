<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's BarListCard.
 *
 * A breakdown as ranked rows: traffic by device, browser, source — each row
 * a label with a tinted bar behind it as wide as its share of the largest
 * item, and its figure at the other end. Tabs switch between lists, the
 * heading over the figures sharing the tab strip's baseline; a single list
 * takes a title in the strip's place. A long list folds behind a "Show more"
 * pill that lets the card grow. `mono` draws every bar in one grey.
 *
 *   const tabs = [
 *     { id: "devices", label: "Devices", items: [{ label: "Desktop", value: 2840, icon: RiMacbookLine }] },
 *     { id: "sources", label: "Sources", items: [{ label: "Direct", value: 4210 }] },
 *   ];
 *   <MeiBarListCard metric-label="Visitors" :tabs="tabs" default-tab="devices" />
 *   <MeiBarListCard title="Pages" metric-label="Views" metric="count" :items="pages" :limit="4" />
 *   <MeiBarListCard mono :items="items" />
 */
import type { Component } from 'vue';

export interface BarListItem {
  label: string;
  value: number;
  /** A flag, an icon — anything about 16px. */
  icon?: Component;
}

export interface BarListTab {
  id: string;
  label: string;
  items: BarListItem[];
}

export interface BarListCardProps {
  /** One list, with no tabs. */
  items?: BarListItem[];
  tabs?: BarListTab[];
  /** The chosen tab (`v-model:tab`). */
  tab?: string;
  defaultTab?: string;
  /** What a row prints at its end: its share (`value`) or its number (`count`). Default `value`. */
  metric?: 'value' | 'count';
  /** The heading over the rows' figures. Default "Visitors". */
  metricLabel?: string;
  /** A single list's heading, where the tab strip would be. */
  title?: string;
  mono?: boolean;
  /** Rows shown before the rest fold away. Default all of them. */
  limit?: number;
  format?: (value: number) => string;
  ariaLabel?: string;
  labels?: BarListLabels;
}

export interface BarListLabels {
  showMore?: (hidden: number) => string;
  showLess?: string;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import MeiTab from '@/base/tabs/mei-tab.vue';
import MeiTabList from '@/base/tabs/mei-tab-list.vue';
import MeiTabs from '@/base/tabs/mei-tabs.vue';
import { useControllable } from '@/aria/controllable';
import { formatInteger, formatPercent } from '@/charts/shared/chart-card-types';

defineOptions({ name: 'MeiBarListCard' });

const props = withDefaults(defineProps<BarListCardProps>(), {
  items: () => [],
  tabs: () => [],
  tab: undefined,
  defaultTab: undefined,
  metric: 'value',
  metricLabel: undefined,
  title: undefined,
  mono: false,
  limit: undefined,
  format: undefined,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:tab': [id: string];
  tabChange: [id: string];
  select: [item: BarListItem];
  /** The folded rows were shown, or folded away again. */
  expand: [expanded: boolean];
}>();

const hasTabs = computed(() => props.tabs.length > 0);
const tab = useControllable<string>(
  () => props.tab,
  () => props.defaultTab ?? props.tabs[0]?.id ?? '',
  (next) => {
    emit('update:tab', next);
    emit('tabChange', next);
  },
);
const current = computed(() => props.tabs.find((entry) => entry.id === tab.value));
const items = computed<BarListItem[]>(() => (hasTabs.value ? (current.value?.items ?? []) : props.items));
const total = computed(() => items.value.reduce((sum, item) => sum + item.value, 0));
const largest = computed(() => Math.max(0, ...items.value.map((item) => item.value)));

/* The fold: a long list shows its first rows until "Show more" */
const expanded = ref(false);
const hiddenCount = computed(() => (props.limit !== undefined && !expanded.value ? Math.max(0, items.value.length - props.limit) : 0));
const visible = computed(() => (hiddenCount.value > 0 ? items.value.slice(0, props.limit) : items.value));
const toggle = () => {
  expanded.value = !expanded.value;
  emit('expand', expanded.value);
};

const rows = computed(() =>
  visible.value.map((item) => ({
    ...item,
    share: total.value > 0 ? item.value / total.value : 0,
    width: largest.value > 0 ? item.value / largest.value : 0,
    figure: props.metric === 'count' ? (props.format ?? formatInteger)(item.value) : formatPercent(total.value > 0 ? item.value / total.value : 0),
  })),
);
const metricLabel = computed(() => props.metricLabel ?? '访客数');
</script>

<template>
  <div role="group" :aria-label="props.ariaLabel ?? props.title" class="flex min-w-0 flex-col rounded-2xl bg-background-secondary-default p-4 pb-3">
    <!-- Tabs (or a title) on the left, the rows' heading on the right, on one baseline -->
    <div class="flex items-end justify-between gap-4">
      <MeiTabs v-if="hasTabs" v-model="tab" class="min-w-0">
        <MeiTabList :aria-label="props.ariaLabel ?? '明细'">
          <MeiTab v-for="entry in props.tabs" :key="entry.id" :value="entry.id">{{ entry.label }}</MeiTab>
        </MeiTabList>
      </MeiTabs>
      <p v-else-if="props.title" class="text-body-medium text-foreground-icon-secondary">{{ props.title }}</p>
      <p class="pb-2.5 text-body-medium whitespace-nowrap text-foreground-icon-tertiary">{{ metricLabel }}</p>
    </div>

    <!-- The rows; a folding list fades out under its pill -->
    <div class="relative mt-2" :class="hiddenCount > 0 && 'mask-b-from-70% mask-b-to-95%'">
      <ul class="flex flex-col gap-0.5">
        <li v-for="row in rows" :key="row.label">
          <button
            type="button"
            class="relative grid h-10 w-full cursor-pointer grid-cols-[max-content_minmax(0,1fr)_max-content] items-center gap-3 rounded-xl px-3 text-left outline-none transition-[filter] duration-150 hover:brightness-95 focus-visible:ring-2 focus-visible:ring-border-focus-ring dark:hover:brightness-110"
            @click="emit('select', row)"
          >
            <!-- The bar is the row's backdrop: as wide as the item stands to the largest one -->
            <span
              class="mei-chart-grow-wide absolute inset-y-0 left-0 rounded-xl"
              :class="props.mono ? 'bg-chart-neutral/70' : 'bg-chart-6/15'"
              :style="{ width: `${row.width * 100}%` }"
              aria-hidden="true"
            />
            <span class="relative flex w-4 shrink-0 justify-center text-foreground-icon-tertiary">
              <component :is="row.icon" v-if="row.icon" class="size-4" aria-hidden="true" />
            </span>
            <span class="relative truncate text-body-medium text-text-primary">{{ row.label }}</span>
            <span class="relative text-body-medium text-text-primary tabular-nums">{{ row.figure }}</span>
          </button>
        </li>
      </ul>

      <div v-if="hiddenCount > 0 || expanded" class="sticky bottom-0 flex justify-center pt-1 pb-1">
        <button
          type="button"
          class="h-7 cursor-pointer rounded-full border border-border-button-default bg-foreground-full px-3 text-body-regular text-foreground-icon-secondary shadow-[0_1px_2px_rgba(0,0,0,0.05)] outline-none transition-colors duration-150 hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          :aria-expanded="expanded"
          @click="toggle"
        >
          {{ expanded ? (props.labels?.showLess ?? '收起') : (props.labels?.showMore ? props.labels.showMore(hiddenCount) : `显示更多（还有 ${hiddenCount} 项）`) }}
        </button>
      </div>
    </div>
  </div>
</template>
