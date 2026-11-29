import { inject, type InjectionKey, type Ref } from 'vue';
import { injectDialogRootContext } from 'reka-ui';
import { controlledOpen, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import { useControllable } from '@/aria/controllable';

/**
 * Marks the subtree under a MeiModalTrigger / MeiDrawerTrigger: the overlays
 * inside reuse that trigger's DialogRoot instead of starting their own.
 *
 * `modal` is where the overlay inside publishes its own `modal` prop: the
 * trigger owns the DialogRoot, so that is the only way `modal="false"` on a
 * MeiModal reaches Reka. The trigger's own `modal` prop wins when both set one.
 */
export const ModalTriggerKey: InjectionKey<{ close: () => void; modal: Ref<boolean | undefined> }> = Symbol('MeiModalTrigger');

/** Where MeiModalHeader publishes its description's id, so the dialog is described by it. */
export interface DialogDescriptionContext {
  register: (id: string) => void;
  unregister: (id: string) => void;
}

export const DialogDescriptionKey: InjectionKey<DialogDescriptionContext> = Symbol('MeiDialogDescription');

/** Where MeiModalHeader announces itself: the surface names the dialog with the
 *  header's title when there is one, and with a hidden title otherwise. */
export interface DialogTitleContext {
  register: () => void;
  unregister: () => void;
}

export const DialogTitleKey: InjectionKey<DialogTitleContext> = Symbol('MeiDialogTitle');

/** The slice of Reka's dialog-root context MeiUI reads. Spelled out rather
 *  than inferred: the emitted declarations would otherwise have to name
 *  Reka's internal `DialogRootContext`, which it does not export. */
export interface DialogRootSnapshot {
  open: Readonly<Ref<boolean>>;
  onOpenChange: (open: boolean) => void;
  descriptionId: string;
}

/** The dialog state a MeiModal / MeiDrawer runs on; `null` outside a Reka dialog. */
export function useDialogRoot(): DialogRootSnapshot | null {
  return injectDialogRootContext(null);
}

/**
 * The open state of a dialog that drives a Reka `DialogRoot` from outside.
 *
 * Left to itself, an uncontrolled `DialogRoot` keeps its state in Reka's own
 * context, where nothing outside its subtree can reach it: a `close()` handed
 * to a slot could then only emit an event that, uncontrolled, nobody is
 * listening for. So the state lives in the component and Reka is always given
 * `open` — controlled usage still wins, through `controlledOpen(props)`.
 */
export function useDialogOpen(props: OverlayTriggerStateProps, onChange: (open: boolean) => void) {
  const open = useControllable<boolean>(() => controlledOpen(props), () => props.defaultOpen ?? false, onChange);
  return { open, setRootOpen: (value: boolean) => (open.value = value) };
}

/** Ported from BoardUI `components/base/modal/modal.tsx` (`useModalClose`, MIT):
 *  closes the surrounding Modal, Drawer, or AlertDialog. A no-op outside one. */
export function useModalClose(): () => void {
  const root = useDialogRoot();
  return () => root?.onOpenChange(false);
}
