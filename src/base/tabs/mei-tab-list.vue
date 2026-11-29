<script lang="ts">
/**
 * Ported from BoardUI `components/base/tabs/tabs.tsx` (`TabList`, MIT).
 *
 * The tab strip of underline tabs: it sits on a 1px border/button/default
 * baseline, and the active tab paints a 2px color/blue/600 underline over it
 * that slides between tabs. Put MeiTabs inside; `aria-label` names the list.
 *
 *   <MeiTabList aria-label="分区">…</MeiTabList>
 */
export interface TabListProps {}
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, useAttrs } from 'vue';
import { TabsList } from 'reka-ui';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiTabList', inheritAttrs: false });

defineProps<TabListProps>();
const attrs = useAttrs();

/* The underline: measured from the selected tab, so labels of any width work. */
type Underline = { left: number; width: number };
const wrapperRef = ref<HTMLElement | null>(null);
const underline = shallowRef<Underline | null>(null);

onMounted(() => {
  const el = wrapperRef.value;
  if (!el) return;
  const measure = () => {
    const selected = el.querySelector<HTMLElement>("[role='tab'][data-state='active']");
    if (selected) underline.value = { left: selected.offsetLeft, width: selected.offsetWidth };
  };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(el);
  // Labels and fonts can change width without resizing the full tab strip.
  const observeTabs = () => el.querySelectorAll("[role='tab']").forEach((tab) => observer.observe(tab));
  observeTabs();
  const mutation = new MutationObserver(() => {
    observeTabs();
    measure();
  });
  mutation.observe(el, { attributes: true, childList: true, characterData: true, subtree: true, attributeFilter: ['data-state'] });
  onUnmounted(() => {
    mutation.disconnect();
    observer.disconnect();
  });
});

const classes = computed(() => cx('flex w-full items-center gap-1 border-b border-separator-border', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const underlineStyle = computed(() =>
  underline.value ? { transform: `translateX(${underline.value.left}px)`, width: `${underline.value.width}px` } : undefined,
);
</script>

<template>
  <div ref="wrapperRef" class="relative w-full">
    <TabsList v-bind="restAttrs" :class="classes"><slot /></TabsList>
    <span
      v-if="underline"
      aria-hidden="true"
      class="pointer-events-none absolute bottom-0 left-0 h-0.5 bg-accent-600 transition-[transform,width] duration-200 ease"
      :style="underlineStyle"
    />
  </div>
</template>
