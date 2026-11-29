<script lang="ts">
/**
 * Ported from BoardUI `components/base/popover/popover.tsx` (`Popover`, `PopoverHeader`,
 * `PopoverFooter`, MIT).
 *
 * Free-form content anchored to a trigger: a share link, a short form, an
 * explanation behind an info icon. Non-modal (no scroll lock), dismissable by
 * Escape or an outside press; focus moves in on open and returns to the trigger.
 * The surface is the composer permission popover's recipe: radius 20 with p-1.5,
 * 1px border/button/default, background/primary, shadow/dropdown, with the menu
 * family's motion (150ms fade, scale 0.95, 2px blur) grown from the point
 * nearest the trigger. The optional caret is Tooltip's, in the same colours.
 *
 *   <MeiPopoverTrigger>
 *     <MeiButton variant="secondary">Share</MeiButton>
 *     <MeiPopover show-arrow>
 *       <MeiPopoverHeader title="Share dashboard" description="…" />
 *       …content…
 *       <MeiPopoverFooter><MeiButton variant="secondary">Cancel</MeiButton></MeiPopoverFooter>
 *     </MeiPopover>
 *   </MeiPopoverTrigger>
 *
 * Standalone (no trigger component): control it with `v-model:open` (or
 * `isOpen` / `onOpenChange`) and pass the trigger element as `trigger` so it
 * knows what to anchor to.
 */
export interface PopoverProps extends OverlayTriggerStateProps {
  placement?: OverlayPlacement;
  /** Distance from the trigger. Default 10 with the caret, 8 without. */
  offset?: number;
  crossOffset?: number;
  shouldFlip?: boolean;
  containerPadding?: number;
  /** Draw a caret pointing at the trigger. */
  showArrow?: boolean;
  /** Accessible name when the content has no MeiPopoverHeader title. */
  ariaLabel?: string;
  /** Classes on the inner dialog; `p-0` suits menu-like rows that pad themselves. */
  dialogClassName?: string;
  /** Standalone use: the element to anchor to, when there is no MeiPopoverTrigger. */
  trigger?: HTMLElement | null;
}
</script>

<script setup lang="ts">
import { computed, provide, ref, shallowRef, useAttrs, useId, watch } from 'vue';
import { cx } from '@/utils/cx';
import MeiFloatingPanel from '@/aria/floating/mei-floating-panel.vue';
import MeiOverlayArrow from '@/aria/floating/mei-overlay-arrow.vue';
import { provideFloatingAnchor } from '@/aria/island';
import type { OverlayPlacement } from '@/aria/floating';
import { useControllable } from '@/aria/controllable';
import { OVERLAY_DEFAULTS, controlledOpen, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import { PopoverTitleKey, usePopover } from './popover-context';
import { TOOLTIP_CARET_CLASS, caretFor } from '@/base/tooltip/tooltip-styles';

defineOptions({ name: 'MeiPopover', inheritAttrs: false });

const props = withDefaults(defineProps<PopoverProps>(), {
  ...OVERLAY_DEFAULTS,
  placement: 'bottom',
  offset: undefined,
  crossOffset: 0,
  shouldFlip: true,
  containerPadding: 12,
  showArrow: false,
  trigger: null,
});
const attrs = useAttrs();
// For a standalone popover's `v-model:open`; one inside a MeiPopoverTrigger reports through it instead
const emit = defineEmits<{ 'update:isOpen': [value: boolean]; 'update:open': [value: boolean] }>();

const parent = usePopover();

// Standalone popovers own their open state and anchor to the `trigger` element
const ownOpen = useControllable<boolean>(
  () => controlledOpen(props),
  () => false,
  (value) => {
    props.onOpenChange?.(value);
    emit('update:isOpen', value);
    emit('update:open', value);
  },
);
if (!parent) {
  const anchor = provideFloatingAnchor(shallowRef<HTMLElement | null>(props.trigger));
  watch(
    () => props.trigger,
    (element) => {
      anchor.value = element ?? null;
    },
  );
}

const isOpen = computed(() => (parent ? parent.isOpen.value : ownOpen.value));
const setOpen = (next: boolean) => {
  if (parent) parent.setOpen(next);
  else ownOpen.value = next;
};
const close = () => setOpen(false);

const panel = ref<InstanceType<typeof MeiFloatingPanel> | null>(null);
// Hand the positioned element to the trigger for outside-press dismissal
watch(
  () => panel.value?.floating ?? null,
  (element) => {
    if (parent) parent.panel.value = element ?? null;
  },
  { flush: 'post' },
);

// The header title names the dialog
const titleId = parent ? parent.titleId : shallowRef<string | undefined>(undefined);
provide(PopoverTitleKey, titleId);
const popoverId = parent?.popoverId ?? useId();

const offset = computed(() => props.offset ?? (props.showArrow ? 10 : 8));

const classes = computed(() =>
  cx(
    'z-(--z-index-floating) w-80 max-w-[calc(100vw-32px)]',
    'rounded-[20px] border border-border-button-default bg-background-primary-default p-1.5 shadow-dropdown',
    'origin-(--trigger-anchor-point) transition-[opacity,scale,filter] duration-150 ease-out',
    'data-[entering]:opacity-0 data-[exiting]:opacity-0',
    'motion-safe:data-[entering]:scale-95 motion-safe:data-[entering]:blur-[2px]',
    'motion-safe:data-[exiting]:scale-95 motion-safe:data-[exiting]:blur-[2px]',
    attrs.class as string | undefined,
  ),
);
const dialogClasses = computed(() => cx('flex flex-col gap-3 p-2.5 outline-none', props.dialogClassName));
const caretStyle = (shadow: string) => ({ filter: `drop-shadow(${shadow} rgb(0 0 0 / 0.05))` });
</script>

<template>
  <MeiFloatingPanel
    ref="panel"
    :open="isOpen"
    :placement="props.placement"
    :offset="offset"
    :cross-offset="props.crossOffset"
    :should-flip="props.shouldFlip"
    :container-padding="props.containerPadding"
    :exit-ms="150"
    auto-focus
    :id="popoverId"
    :class="classes"
    @dismiss="close"
  >
    <MeiOverlayArrow v-if="props.showArrow" v-slot="{ placement }">
      <svg
        :width="caretFor(placement).width"
        :height="caretFor(placement).height"
        :viewBox="`0 0 ${caretFor(placement).width} ${caretFor(placement).height}`"
        :class="TOOLTIP_CARET_CLASS"
        :style="caretStyle(caretFor(placement).shadow)"
        aria-hidden="true"
      >
        <path :d="caretFor(placement).path" />
      </svg>
    </MeiOverlayArrow>
    <div
      role="dialog"
      tabindex="-1"
      :aria-label="props.ariaLabel"
      :aria-labelledby="titleId"
      :class="dialogClasses"
    >
      <slot :close="close" />
    </div>
  </MeiFloatingPanel>
</template>
