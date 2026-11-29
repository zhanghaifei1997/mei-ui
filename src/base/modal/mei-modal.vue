<script lang="ts">
/**
 * Ported from BoardUI `components/base/modal/modal.tsx` (`Modal`, MIT).
 *
 * A centred dialog over a dimmed page: focus is trapped inside and returns to
 * the trigger on close, the page behind stops scrolling, and Escape or a press
 * on the backdrop dismisses it.
 *
 *   <MeiModalTrigger>
 *     <MeiButton>邀请成员</MeiButton>
 *     <MeiModal>
 *       <template #default="{ close }">
 *         <MeiModalHeader title="邀请成员" description="…" />
 *         <MeiModalBody>…</MeiModalBody>
 *         <MeiModalFooter>
 *           <MeiButton variant="secondary" @click="close">取消</MeiButton>
 *           <MeiButton @click="close">发送邀请</MeiButton>
 *         </MeiModalFooter>
 *       </template>
 *     </MeiModal>
 *   </MeiModalTrigger>
 *
 * Or control it from your own state with `isOpen` / `onOpenChange` (`v-model:open`),
 * no trigger needed.
 *
 * `modal="false"` (with `portal={false}` on MeiUIRoot, or a `portal` target
 * inside it) is for a dialog that belongs to a window of the host's rather
 * than to the page: the overlay covers only that container, the rest of the
 * page stays clickable and is not hidden from screen readers, and focus is
 * not trapped. Dialogs, drawers and the command palette all take `modal`.
 *
 * Surface and motion follow Settings Modal: black/70 backdrop fading over
 * 300ms; the panel fades and sharpens from scale 0.85 and a 4px blur over
 * 300ms on the iOS sheet curve, and plays the same transition in reverse
 * before it unmounts.
 */
export interface ModalProps extends OverlayTriggerStateProps {
  /** Panel width: 400, 480 (default), 640, or 800px. */
  size?: ModalSize;
  /** `alertdialog` for confirmations that interrupt the user; see MeiAlertDialog. */
  role?: 'dialog' | 'alertdialog';
  /** Accessible name when the content has no MeiModalHeader title. */
  ariaLabel?: string;
  /** Classes on the panel surface. */
  className?: string;
  /** Classes on the full-screen overlay, e.g. to align the panel to the top. */
  overlayClassName?: string;
  /** Close on a backdrop press. Default true. */
  isDismissable?: boolean;
  /** Ignore Escape. */
  isKeyboardDismissDisabled?: boolean;
  /**
   * `true` (default): the rest of the page is inert while the dialog is
   * open — nothing else takes a click or a focus, and only the dialog is
   * read by a screen reader. `false`: the page around it stays live. Set it
   * here or on the MeiModalTrigger — this one applies when the trigger leaves it out.
   */
  modal?: boolean;
}

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';
</script>

<script setup lang="ts">
import { computed, inject, watchEffect } from 'vue';
import { DialogRoot } from 'reka-ui';
import { cx } from '@/utils/cx';
import { OVERLAY_DEFAULTS, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import MeiDialogSurface from './mei-dialog-surface.vue';
import { ModalTriggerKey, useDialogOpen, useDialogRoot } from './modal-context';

defineOptions({ name: 'MeiModal', inheritAttrs: false });

const props = withDefaults(defineProps<ModalProps>(), {
  ...OVERLAY_DEFAULTS,
  size: 'md',
  role: 'dialog',
  isDismissable: true,
  isKeyboardDismissDisabled: false,
  modal: undefined,
});
const emit = defineEmits<{ 'update:isOpen': [value: boolean]; 'update:open': [value: boolean] }>();

// Inside a MeiModalTrigger the DialogRoot already exists and owns the state; standalone, start one
const triggerRoot = useDialogRoot();
const trigger = inject(ModalTriggerKey, null);
const insideTrigger = trigger !== null || triggerRoot !== null;

// Inside a trigger the DialogRoot is the trigger's, so `modal` is handed to it rather than to a DialogRoot of our own
watchEffect(() => {
  if (trigger && props.modal !== undefined) trigger.modal.value = props.modal;
});
const modal = computed(() => props.modal ?? true);

const onUpdate = (value: boolean) => {
  props.onOpenChange?.(value);
  emit('update:isOpen', value);
  emit('update:open', value);
};
const { open, setRootOpen } = useDialogOpen(props, onUpdate);

const SIZES = { sm: 'max-w-[400px]', md: 'max-w-[480px]', lg: 'max-w-[640px]', xl: 'max-w-[800px]' } as const;

/**
 * The slot's `close`: the same thing the header's X does — tell the
 * DialogRoot that owns the state (the trigger's inside one, our own
 * otherwise). Emitting alone is not enough: uncontrolled, nobody is listening
 * for the event, and Cancel would do nothing.
 */
const close = () => (insideTrigger && triggerRoot ? triggerRoot.onOpenChange(false) : setRootOpen(false));

const overlayClasses = 'mei-ui mei-island group/modal z-(--z-index-overlay) flex items-center justify-center p-4 sm:p-6';
const backdropClasses =
  'absolute inset-0 bg-black/70 transition-opacity duration-300 ease-out group-data-[entering]/modal:opacity-0 group-data-[exiting]/modal:opacity-0';
const panelClasses = computed(() => cx('max-h-full', SIZES[props.size]));
const dialogClasses = 'flex min-h-0 flex-col gap-2 overflow-clip py-4 outline-none rounded-3xl border border-separator-border bg-background-full shadow-xs';
const surfaceProps = computed(() => ({
  overlayClassName: cx(overlayClasses, props.overlayClassName),
  backdropClassName: backdropClasses,
  panelClassName: panelClasses.value,
  dialogClassName: cx(dialogClasses, props.className),
  motion: 'modal' as const,
  role: props.role,
  ariaLabel: props.ariaLabel,
  isDismissable: props.isDismissable,
  isKeyboardDismissDisabled: props.isKeyboardDismissDisabled,
}));
</script>

<template>
  <DialogRoot v-if="!insideTrigger" :open="open" :modal="modal" @update:open="setRootOpen">
    <MeiDialogSurface v-bind="surfaceProps"><slot :close="close" /></MeiDialogSurface>
  </DialogRoot>
  <MeiDialogSurface v-else v-bind="surfaceProps"><slot :close="close" /></MeiDialogSurface>
</template>
