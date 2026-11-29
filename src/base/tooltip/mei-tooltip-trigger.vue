<script lang="ts">
/**
 * Ported from BoardUI `components/base/tooltip/tooltip.tsx` (`TooltipTrigger`, MIT).
 *
 * The trigger, then the MeiTooltip. Hover opens after `delay`, leaving closes
 * after `closeDelay`; keyboard focus opens immediately, and blur or Escape
 * closes. The trigger can be any button-like component (MeiButton, a plain
 * `<button>`): it is the first child of the default slot. The tooltip surface
 * is non-interactive, so moving off the trigger never keeps it open.
 *
 *   <MeiTooltipTrigger>
 *     <MeiButton variant="secondary">移上来试试</MeiButton>
 *     <MeiTooltip size="md">提示文字</MeiTooltip>
 *   </MeiTooltipTrigger>
 */
export interface TooltipTriggerProps extends OverlayTriggerStateProps {
  /** ms to wait after the pointer arrives. Default 0. */
  delay?: number;
  /** ms to wait after the pointer leaves. Default 0. */
  closeDelay?: number;
}
</script>

<script setup lang="ts">
import { onUnmounted, shallowRef, useAttrs, useSlots } from 'vue';
import { useControllable } from '@/aria/controllable';
import { OVERLAY_DEFAULTS, controlledOpen, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import { isKeyboardModality } from '@/aria/modality';
import { provideFloatingAnchor } from '@/aria/island';
import { splitTriggerSlot, unwrapElement, withTriggerProps } from '@/aria/trigger-slot';
import { provideTooltipTrigger } from './tooltip-context';

defineOptions({ name: 'MeiTooltipTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<TooltipTriggerProps>(), {
  ...OVERLAY_DEFAULTS,
  delay: 0,
  closeDelay: 0,
});
const emit = defineEmits<{ 'update:isOpen': [value: boolean]; 'update:open': [value: boolean] }>();

const isOpen = useControllable<boolean>(
  () => controlledOpen(props),
  () => props.defaultOpen ?? false,
  (value) => {
    props.onOpenChange?.(value);
    emit('update:isOpen', value);
    emit('update:open', value);
  },
);

let openTimer: ReturnType<typeof setTimeout> | undefined;
let closeTimer: ReturnType<typeof setTimeout> | undefined;

const open = (delay: number) => {
  clearTimeout(closeTimer);
  if (isOpen.value) return;
  clearTimeout(openTimer);
  if (delay <= 0) isOpen.value = true;
  else openTimer = setTimeout(() => (isOpen.value = true), delay);
};

const scheduleClose = (delay: number) => {
  clearTimeout(openTimer);
  if (!isOpen.value) return;
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => (isOpen.value = false), delay);
};

const closeNow = () => {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
  isOpen.value = false;
};

onUnmounted(() => {
  clearTimeout(openTimer);
  clearTimeout(closeTimer);
});

const context = provideTooltipTrigger({ isOpen, closeNow });
const trigger = provideFloatingAnchor(shallowRef<HTMLElement | null>(null));
const slots = useSlots();
const attrs = useAttrs();

// The slot is split afresh on every call (as Dropdown and Popover do), so the tooltip's content
// never lags behind what the parent is rendering
const parts = () => splitTriggerSlot(slots.default?.() ?? []);
const hasTrigger = () => parts().trigger !== null;

// Built in the template, per render: a clone with a `ref` must be made while
// this component is rendering (see `withTriggerProps`).
//
// This trigger is also transparent: when it is itself the trigger of a
// Dropdown or a Popover (`<MeiDropdown><MeiTooltipTrigger>…`), that outer
// trigger hands its wiring — `id`, `aria-expanded`, the click that opens the
// menu — down as attributes, and those must reach the same element as the
// tooltip's own hover and focus handling.
const renderTrigger = () => {
  const node = parts().trigger;
  if (!node) return null;
  return withTriggerProps(node, {
    ...attrs,
    ref: (value: unknown) => {
      trigger.value = unwrapElement(value);
    },
    'aria-describedby': isOpen.value ? context.tooltipId : attrs['aria-describedby'],
    onPointerenter: (event: PointerEvent) => {
      if (event.pointerType !== 'touch') open(props.delay);
    },
    onPointerleave: (event: PointerEvent) => {
      if (event.pointerType !== 'touch') scheduleClose(props.closeDelay);
    },
    onFocusin: () => {
      // Focus that follows a pointer press must not pop the tooltip; keyboard focus does
      if (isKeyboardModality()) open(0);
    },
    onFocusout: () => closeNow(),
  });
};
</script>

<template>
  <component :is="renderTrigger()" v-if="hasTrigger()" />
  <template v-for="(node, index) in parts().rest" :key="node.key ?? index">
    <component :is="node" />
  </template>
</template>
