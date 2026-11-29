<script lang="ts">
/** Ported from BoardUI `components/base/context-menu/context-menu.tsx` (MIT).
 *  The wrapper inside a MeiContextMenuTrigger: Reka's trigger plus the keyboard
 *  opening and the scroll-to-close behaviour. Internal. */
export interface ContextMenuTriggerInnerProps {
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, watch } from 'vue';
import { ContextMenuTrigger, injectContextMenuRootContext } from 'reka-ui';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiContextMenuTriggerInner', inheritAttrs: false });

const props = withDefaults(defineProps<ContextMenuTriggerInnerProps>(), { isDisabled: false });
const slots = defineSlots<{ default?: (props: { isOpen: boolean }) => unknown }>();

const root = injectContextMenuRootContext(null);
const isOpen = computed(() => Boolean(root?.open.value));
const close = () => root?.onOpenChange(false);

const wrapperAttrs = useAttrs();
const wrapperClass = computed(() => cx('contents [-webkit-touch-callout:none]', wrapperAttrs.class as string | undefined));

// Keyboard openings have no pointer: Reka then anchors the menu to this
// wrapper itself, at its start edge.
const onKeydown = (event: KeyboardEvent) => {
  if (props.isDisabled || event.defaultPrevented) return;
  if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
  event.preventDefault();
  root?.onOpenChange(true);
};

// The menu is non-modal and its anchor stays put, so, like the browser's own
// menu, it closes when the page scrolls (a scroll inside a panel does not count).
watch(isOpen, (open, _previous, onCleanup) => {
  if (!open) return;
  const onScroll = (event: Event) => {
    const target = event.target as Element | null;
    if (target instanceof Element && target.closest('[data-context-menu]')) return;
    close();
  };
  document.addEventListener('scroll', onScroll, true);
  onCleanup(() => document.removeEventListener('scroll', onScroll, true));
});
</script>

<template>
  <ContextMenuTrigger as-child :disabled="props.isDisabled">
    <div :class="wrapperClass" :data-open="isOpen || undefined" @keydown="onKeydown">
      <slot :is-open="isOpen" />
    </div>
  </ContextMenuTrigger>
</template>
