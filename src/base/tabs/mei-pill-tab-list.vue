<script lang="ts">
/**
 * Ported from BoardUI `components/base/tabs/pill-tab.tsx` (`PillTabList`, MIT).
 *
 * The strip of pill tabs. It owns the animated selection background so it can
 * slide between pills with a subtle spring-like settle; each MeiPillTab says
 * whether it is the selected one.
 *
 *   <MeiPillTabList>
 *     <MeiPillTab :is-selected="panel === 'changes'" @select="panel = 'changes'">变更</MeiPillTab>
 *     <MeiPillTab :is-selected="panel === 'browser'" @select="panel = 'browser'">浏览器</MeiPillTab>
 *   </MeiPillTabList>
 *
 * These switchers drive local view state, not routed tab panels — for those,
 * use MeiTabs.
 */
export interface PillTabListProps {}
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { pillTabStyles, type PillTabVariant } from './pill-tab-styles';

defineOptions({ name: 'MeiPillTabList', inheritAttrs: false });

defineProps<PillTabListProps>();
const attrs = useAttrs();

/* The selection background: measured from the selected pill. */
type Thumb = { left: number; top: number; width: number; height: number; variant: PillTabVariant };
const innerRef = ref<HTMLElement | null>(null);
const thumb = shallowRef<Thumb | null>(null);

onMounted(() => {
  const el = innerRef.value;
  if (!el) return;
  const measure = () => {
    const selected = el.querySelector<HTMLElement>('[data-pill-selected]');
    if (!selected) return;
    thumb.value = {
      left: selected.offsetLeft,
      top: selected.offsetTop,
      width: selected.offsetWidth,
      height: selected.offsetHeight,
      variant: selected.dataset.pillVariant === 'gray' ? 'gray' : 'blue',
    };
  };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(el);
  const observeTabs = () => el.querySelectorAll('button').forEach((tab) => observer.observe(tab));
  observeTabs();
  const mutation = new MutationObserver(() => {
    observeTabs();
    measure();
  });
  mutation.observe(el, {
    attributes: true,
    childList: true,
    characterData: true,
    subtree: true,
    attributeFilter: ['data-pill-selected'],
  });
  onUnmounted(() => {
    mutation.disconnect();
    observer.disconnect();
  });
});

const classes = computed(() => cx('relative inline-flex items-center gap-1', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const thumbClasses = computed(() =>
  thumb.value
    ? cx(
        'pointer-events-none absolute left-0 top-0',
        'transition-[transform,width,height] duration-300',
        '[transition-timing-function:cubic-bezier(0.34,1.2,0.64,1)]',
        pillTabStyles.radius[thumb.value.variant],
        pillTabStyles.thumb[thumb.value.variant],
      )
    : undefined,
);
const thumbStyle = computed(() =>
  thumb.value
    ? { transform: `translate(${thumb.value.left}px, ${thumb.value.top}px)`, width: `${thumb.value.width}px`, height: `${thumb.value.height}px` }
    : undefined,
);
</script>

<template>
  <div ref="innerRef" v-bind="restAttrs" role="group" :class="classes">
    <span v-if="thumb" aria-hidden="true" :class="thumbClasses" :style="thumbStyle" />
    <slot />
  </div>
</template>
