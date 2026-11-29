<script lang="ts">
/**
 * Ported from BoardUI `components/base/drawer/drawer.tsx` (MIT).
 *
 * A panel that slides in from an edge of the screen over a dimmed page. It is
 * MeiModal's sibling: focus is trapped and returns to the trigger, the page
 * stops scrolling, and Escape or a press on the backdrop closes it. The
 * header, body, footer and trigger are Modal's, exported again under Drawer
 * names (MeiDrawerHeader = MeiModalHeader, …).
 *
 *   <MeiDrawerTrigger>
 *     <MeiButton>筛选</MeiButton>
 *     <MeiDrawer placement="end">
 *       <MeiDrawerHeader title="筛选" />
 *       <MeiDrawerBody>…</MeiDrawerBody>
 *       <MeiDrawerFooter>…</MeiDrawerFooter>
 *     </MeiDrawer>
 *   </MeiDrawerTrigger>
 *
 * The panel floats 12px inside the viewport (8px on phones) at radius/3xl.
 * `start` and `end` follow the reading direction, so an end drawer opens from
 * the left in RTL.
 *
 * `modal="false"` opens it without making the page inert — for a drawer that
 * belongs to a window of the host's; see MeiModal.
 *
 * Motion: the panel slides in from past its edge and sharpens from a 4px
 * blur over 300ms on the iOS sheet curve (Modal's timing), and slides back
 * out the same way; the black/40 backdrop fades with it. Reduced motion
 * swaps the slide for a fade.
 */
export type DrawerPlacement = 'start' | 'end' | 'top' | 'bottom';
export type DrawerSize = 'sm' | 'md' | 'lg';

export interface DrawerProps extends OverlayTriggerStateProps {
  /** The edge the panel slides in from. `start` and `end` follow the reading direction. */
  placement?: DrawerPlacement;
  /** Width of a start or end drawer: `sm` 320px, `md` 400px (default), or `lg` 600px. */
  size?: DrawerSize;
  /** Accessible name when the content has no MeiDrawerHeader title. */
  ariaLabel?: string;
  /** Classes on the panel surface. */
  className?: string;
  /** Classes on the full-screen overlay. */
  overlayClassName?: string;
  /** Close on a backdrop press. Default true. */
  isDismissable?: boolean;
  /** Ignore Escape. */
  isKeyboardDismissDisabled?: boolean;
  /**
   * Whether the page around the drawer is inert while it is open. Default
   * true; see MeiModal. Set it here or on the MeiDrawerTrigger.
   */
  modal?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, watchEffect } from 'vue';
import { DialogRoot } from 'reka-ui';
import { cx } from '@/utils/cx';
import { OVERLAY_DEFAULTS, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import MeiDialogSurface from '@/base/modal/mei-dialog-surface.vue';
import { ModalTriggerKey, useDialogOpen, useDialogRoot } from '@/base/modal/modal-context';

defineOptions({ name: 'MeiDrawer', inheritAttrs: false });

const props = withDefaults(defineProps<DrawerProps>(), {
  ...OVERLAY_DEFAULTS,
  placement: 'end',
  size: 'md',
  isDismissable: true,
  isKeyboardDismissDisabled: false,
  modal: undefined,
});
const emit = defineEmits<{ 'update:isOpen': [value: boolean]; 'update:open': [value: boolean] }>();

// Inside a MeiDrawerTrigger the DialogRoot already exists and owns the state; standalone, start one
const triggerRoot = useDialogRoot();
const trigger = inject(ModalTriggerKey, null);
const insideTrigger = trigger !== null || triggerRoot !== null;

// Inside a trigger the DialogRoot is the trigger's, so `modal` is handed to it rather than to a DialogRoot of our own
watchEffect(() => {
  if (trigger && props.modal !== undefined) trigger.modal.value = props.modal;
});
const isModal = computed(() => props.modal ?? true);

const onUpdate = (value: boolean) => {
  props.onOpenChange?.(value);
  emit('update:isOpen', value);
  emit('update:open', value);
};
const { open, setRootOpen } = useDialogOpen(props, onUpdate);

/**
 * The slot's `close`: tell the DialogRoot that owns the state (the trigger's
 * inside one, our own otherwise). Emitting alone is not enough: uncontrolled,
 * nobody is listening for the event, and Cancel would do nothing.
 */
const close = () => (insideTrigger && triggerRoot ? triggerRoot.onOpenChange(false) : setRootOpen(false));

// The overlay's viewport / container geometry comes from MeiDialogSurface.
// It is the flex container that puts the panel at its edge: without `flex`, the
// placement's justify-* / items-* do nothing and every drawer lands on the left.
const overlay = 'group/drawer z-(--z-index-overlay) flex p-2 sm:p-3';
const backdrop =
  'absolute inset-0 bg-black/40 transition-opacity duration-300 ease-out group-data-[entering]/drawer:opacity-0 group-data-[exiting]/drawer:opacity-0';
const modal = [
  'relative flex w-full flex-col outline-none',
  'transform-gpu transition-[translate,filter,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]',
  'motion-safe:data-[entering]:blur-[4px] motion-safe:data-[exiting]:blur-[4px]',
  'motion-reduce:data-[entering]:opacity-0 motion-reduce:data-[exiting]:opacity-0',
].join(' ');

// Each panel starts 24px past its edge (the 12px inset plus its shadow),
// so no sliver of it shows before it moves. Literal per edge and direction
// so Tailwind can see every class.
const PLACEMENT = {
  end: {
    overlay: 'justify-end',
    modal: [
      'h-full',
      'motion-safe:ltr:data-[entering]:translate-x-[calc(100%+24px)] motion-safe:ltr:data-[exiting]:translate-x-[calc(100%+24px)]',
      'motion-safe:rtl:data-[entering]:-translate-x-[calc(100%+24px)] motion-safe:rtl:data-[exiting]:-translate-x-[calc(100%+24px)]',
    ].join(' '),
  },
  start: {
    overlay: 'justify-start',
    modal: [
      'h-full',
      'motion-safe:ltr:data-[entering]:-translate-x-[calc(100%+24px)] motion-safe:ltr:data-[exiting]:-translate-x-[calc(100%+24px)]',
      'motion-safe:rtl:data-[entering]:translate-x-[calc(100%+24px)] motion-safe:rtl:data-[exiting]:translate-x-[calc(100%+24px)]',
    ].join(' '),
  },
  bottom: {
    overlay: 'flex-col items-end',
    modal: 'max-h-[85%] motion-safe:data-[entering]:translate-y-[calc(100%+24px)] motion-safe:data-[exiting]:translate-y-[calc(100%+24px)]',
  },
  top: {
    overlay: 'flex-col items-start',
    modal: 'max-h-[85%] motion-safe:data-[entering]:-translate-y-[calc(100%+24px)] motion-safe:data-[exiting]:-translate-y-[calc(100%+24px)]',
  },
} as const;

// Side drawers only; top and bottom drawers span the screen.
const SIZE = { sm: 'max-w-[320px]', md: 'max-w-[400px]', lg: 'max-w-[600px]' } as const;

const side = computed(() => props.placement === 'start' || props.placement === 'end');

const surfaceProps = computed(() => ({
  overlayClassName: cx('mei-ui mei-island', overlay, PLACEMENT[props.placement].overlay, props.overlayClassName),
  backdropClassName: backdrop,
  panelClassName: cx(modal, PLACEMENT[props.placement].modal, side.value && SIZE[props.size]),
  dialogClassName: cx(
    'flex-1',
    'flex min-h-0 flex-col gap-2 overflow-clip py-4 outline-none rounded-3xl border border-separator-border bg-background-full shadow-xs',
    props.className,
  ),
  motion: 'drawer' as const,
  ariaLabel: props.ariaLabel,
  isDismissable: props.isDismissable,
  isKeyboardDismissDisabled: props.isKeyboardDismissDisabled,
}));
</script>

<template>
  <DialogRoot v-if="!insideTrigger" :open="open" :modal="isModal" @update:open="setRootOpen">
    <MeiDialogSurface v-bind="surfaceProps"><slot :close="close" /></MeiDialogSurface>
  </DialogRoot>
  <MeiDialogSurface v-else v-bind="surfaceProps"><slot :close="close" /></MeiDialogSurface>
</template>
