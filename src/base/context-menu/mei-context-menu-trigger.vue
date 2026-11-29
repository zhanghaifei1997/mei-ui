<script lang="ts">
/**
 * Ported from BoardUI `components/base/context-menu/context-menu.tsx` (`ContextMenuTrigger`, MIT).
 *
 * The target, then its MeiContextMenu. The menu opens on right-click, on a
 * long press with touch, and on Shift+F10 or the Menu key while the target
 * has focus.
 *
 *   <MeiContextMenuTrigger>
 *     <FileTile … />
 *     <MeiContextMenu aria-label="File actions" @action="run">…</MeiContextMenu>
 *   </MeiContextMenuTrigger>
 *
 * With nested triggers the innermost one wins; `isDisabled` lets the
 * browser's own menu through. The wrapper is `display: contents`, so it adds
 * no box; a class here can give it one. The default slot receives `isOpen`,
 * to highlight the target while its menu is open.
 */
export interface ContextMenuTriggerProps extends OverlayTriggerStateProps {
  /** Leave the browser's own menu in place. */
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { ContextMenuRoot } from 'reka-ui';
import { OVERLAY_DEFAULTS, controlledOpen, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import { useDirection } from '@/foundations/direction/direction';
import MeiContextMenuTriggerInner from './mei-context-menu-trigger-inner.vue';

defineOptions({ name: 'MeiContextMenuTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<ContextMenuTriggerProps>(), { ...OVERLAY_DEFAULTS, isDisabled: false });
const emit = defineEmits<{ 'update:isOpen': [value: boolean]; 'update:open': [value: boolean] }>();
const direction = useDirection();

const onOpenChange = (value: boolean) => {
  props.onOpenChange?.(value);
  emit('update:isOpen', value);
  emit('update:open', value);
};

// Reka's root is controlled as soon as `open` is bound, so bind it only when it is given
const rootBindings = computed(() => {
  const controlled = controlledOpen(props);
  return controlled === undefined ? { defaultOpen: props.defaultOpen ?? false } : { open: controlled };
});
</script>

<template>
  <ContextMenuRoot v-bind="{ ...rootBindings, modal: false, dir: direction }" @update:open="onOpenChange">
    <MeiContextMenuTriggerInner :is-disabled="props.isDisabled">
      <template #default="slotProps"><slot v-bind="slotProps" /></template>
    </MeiContextMenuTriggerInner>
  </ContextMenuRoot>
</template>
