import { shallowRef, useSlots, watch, type ShallowRef, type VNode, type VNodeProps } from 'vue';
import { provideFloatingAnchor } from './island';
import { splitTriggerSlot, unwrapElement, withTriggerProps } from './trigger-slot';
import { useOverlayTriggerState, type OverlayTriggerState, type OverlayTriggerStateProps } from './overlay-state';
import { useDismissOnOutsidePress, useTriggerToggle } from '@/utils/dismiss';

/**
 * The shared machinery of BoardUI's trigger components (Dropdown, Popover,
 * Tooltip): the open state with controlled / uncontrolled props, the trigger
 * element that the panel anchors to, outside-press dismissal, and the split
 * of the default slot into "trigger first, overlay after".
 *
 * BoardUI's comment on why dismissal lives here: its menus are non-modal
 * (React Aria's modal scroll lock collapses the page scroll position and
 * yanks sticky layout whenever a menu opens), and the overlay layer couples
 * outside-press dismissal to modality — so the trigger restores it manually.
 */
export function useOverlayTrigger(props: OverlayTriggerStateProps, panelRef: ShallowRef<HTMLElement | null>) {
  const state: OverlayTriggerState = useOverlayTriggerState(props);
  const trigger = shallowRef<HTMLElement | null>(null);
  provideFloatingAnchor(trigger);

  useDismissOnOutsidePress(
    state.isOpen,
    () => state.close(),
    [trigger, panelRef],
  );
  // Pressing the trigger while open closes the overlay instead of reopening it
  const allowOpenChange = useTriggerToggle(state.isOpen, trigger);

  const setOpen = (next: boolean) => {
    if (next && !allowOpenChange(next)) return;
    state.isOpen.value = next;
  };

  const slots = useSlots();
  /**
   * The slot, split afresh on every call: the overlay's rows close over whatever the parent is
   * rendering now. A cached split would keep handing out rows whose handlers still point at
   * objects the parent has since replaced (a board that moves a card makes new columns).
   */
  const parts = () => splitTriggerSlot(slots.default?.() ?? []);
  /** Whether the slot holds a trigger at all. Safe to read anywhere, unlike `triggerVNode`. */
  const hasTrigger = () => parts().trigger !== null;

  /**
   * The trigger vnode, with the trigger role merged in (handlers, `ref`,
   * `aria-*`). Call it from the template, never from a `computed`: the clone
   * carries a `ref`, which Vue resolves against whatever component is
   * rendering, and a computed can be refreshed outside the render (see
   * `withTriggerProps`).
   */
  const triggerVNode = (extra: VNodeProps & Record<string, unknown> = {}): VNode | null => {
    const node = parts().trigger;
    if (!node) return null;
    return withTriggerProps(node, {
      ref: (value: unknown) => {
        trigger.value = unwrapElement(value);
      },
      ...extra,
    });
  };

  /** Everything after the trigger: the overlay. */
  const restVNodes = () => parts().rest;

  /** An attribute the trigger vnode itself was given, such as its `id`: one the caller set is kept over a generated one. */
  const triggerProp = (name: string): unknown => parts().trigger?.props?.[name];

  // Focus goes back to the trigger when the panel closes while it held focus
  // (Escape, or a row that closes the menu); an outside press keeps its own focus.
  watch(state.isOpen, (open, wasOpen) => {
    if (!open && wasOpen && panelRef.value?.contains(document.activeElement)) {
      trigger.value?.focus({ preventScroll: true });
    }
  });

  return { state, trigger, setOpen, hasTrigger, triggerVNode, triggerProp, restVNodes };
}

export type OverlayTrigger = ReturnType<typeof useOverlayTrigger>;
