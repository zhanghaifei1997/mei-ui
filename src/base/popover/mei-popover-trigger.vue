<script lang="ts">
/**
 * Ported from BoardUI `components/base/popover/popover.tsx` (`PopoverTrigger`, MIT).
 *
 * The trigger, then the MeiPopover. Pressing the trigger opens the popover;
 * pressing it again closes it. The trigger can be any BoardUI button: it is
 * the first child of the default slot and receives the press handling and
 * the `aria-*` wiring.
 *
 *   <MeiPopoverTrigger>
 *     <MeiButton variant="secondary">Share</MeiButton>
 *     <MeiPopover show-arrow>…</MeiPopover>
 *   </MeiPopoverTrigger>
 */
export interface PopoverTriggerProps extends OverlayTriggerStateProps {}
</script>

<script setup lang="ts">
import { shallowRef } from 'vue';
import { useOverlayTrigger } from '@/aria/use-overlay-trigger';
import { OVERLAY_DEFAULTS, controlledOpen, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import { providePopover } from './popover-context';

defineOptions({ name: 'MeiPopoverTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<PopoverTriggerProps>(), OVERLAY_DEFAULTS);
const emit = defineEmits<{ 'update:isOpen': [value: boolean]; 'update:open': [value: boolean] }>();

// The popover surface reports its element here once mounted
const panel = shallowRef<HTMLElement | null>(null);

const { state, trigger, setOpen, hasTrigger, triggerVNode, restVNodes } = useOverlayTrigger(
  {
    get isOpen() {
      return controlledOpen(props);
    },
    get defaultOpen() {
      return props.defaultOpen;
    },
    onOpenChange: (value) => {
      props.onOpenChange?.(value);
      emit('update:isOpen', value);
      emit('update:open', value);
    },
  },
  panel,
);

const context = providePopover({
  isOpen: state.isOpen,
  setOpen,
  close: () => setOpen(false),
  panel,
});

// Built in the template, per render: a clone with a `ref` must be made while
// this component is rendering (see `withTriggerProps`).
const triggerProps = () => ({
  'aria-expanded': state.isOpen.value,
  'aria-controls': context.popoverId,
  'aria-haspopup': 'dialog',
  onClick: () => setOpen(!state.isOpen.value),
});
</script>

<template>
  <component :is="triggerVNode(triggerProps())" v-if="hasTrigger()" />
  <template v-for="(node, index) in restVNodes()" :key="node.key ?? index">
    <component :is="node" />
  </template>
</template>
