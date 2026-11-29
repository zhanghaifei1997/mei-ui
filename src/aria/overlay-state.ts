import { type WritableComputedRef } from 'vue';
import { useControllable } from './controllable';

/**
 * The open-state props every overlay shares. The controlled value answers to
 * two names: `isOpen`, React Aria's, and `open`, the one `v-model:open`
 * binds — the components emit `update:open`, so a `v-model:open` that could
 * not control anything would be a silent trap.
 */
export interface OverlayTriggerStateProps {
  isOpen?: boolean;
  /** Controlled open state (`v-model:open`). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
}

/** The controlled value under either name; `undefined` means "not controlled". */
export function controlledOpen(props: OverlayTriggerStateProps): boolean | undefined {
  return props.isOpen ?? props.open;
}

/**
 * Prop defaults for anything with `isOpen` / `defaultOpen`. Vue casts an absent
 * Boolean prop to `false`, which would make every overlay look "controlled as
 * closed"; all therefore default to `undefined`, so uncontrolled really is.
 */
export const OVERLAY_DEFAULTS = {
  isOpen: undefined,
  open: undefined,
  defaultOpen: undefined,
} as const;

export interface OverlayTriggerState {
  /** Whether the overlay is currently open; write to it to change the state. */
  isOpen: WritableComputedRef<boolean>;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

/**
 * The Vue counterpart of React Aria's `useOverlayTriggerState`: open state for
 * an overlay with the usual controlled / uncontrolled props.
 */
export function useOverlayTriggerState(props: OverlayTriggerStateProps): OverlayTriggerState {
  const isOpen = useControllable<boolean>(
    () => controlledOpen(props),
    () => props.defaultOpen ?? false,
    (value) => props.onOpenChange?.(value),
  );
  return {
    isOpen,
    open: () => {
      isOpen.value = true;
    },
    close: () => {
      isOpen.value = false;
    },
    toggle: () => {
      isOpen.value = !isOpen.value;
    },
  };
}
