import { watch, type Ref } from 'vue';
import { unrefElement } from '@vueuse/core';
import type { MaybeElementRef } from '@vueuse/core';

type ElementRef = MaybeElementRef;

/**
 * Ported from BoardUI `utils/use-dismiss-on-outside-press.ts` (MIT).
 *
 * Menu-family overlays are non-modal: no scroll lock and no focus trap. That
 * also means the overlay layer has no outside-press dismissal of its own for
 * some compositions, so this restores just that piece: closes when a
 * pointerdown lands outside every given element (typically the trigger plus
 * the overlay's own content).
 */
export function useDismissOnOutsidePress(isOpen: Ref<boolean>, onDismiss: () => void, refs: ElementRef[]) {
  watch(
    isOpen,
    (open, _previous, onCleanup) => {
      if (!open) return;
      const handlePointerDown = (event: PointerEvent) => {
        const target = event.target as Node;
        if (refs.some((ref) => unrefElement(ref)?.contains(target))) return;
        onDismiss();
      };
      document.addEventListener('pointerdown', handlePointerDown, true);
      onCleanup(() => document.removeEventListener('pointerdown', handlePointerDown, true));
    },
    { immediate: true },
  );
}

/**
 * Companion fix for the same overlays: pressing the trigger while the overlay
 * is open should close it (toggle), but the press can fire an open right
 * after the close within the same interaction, so the overlay never closes.
 *
 * This watches for a pointerdown on the trigger while open and swallows the
 * spurious reopen that follows:
 *
 *   const allowOpenChange = useTriggerToggle(isOpen, triggerRef);
 *   if (allowOpenChange(next)) setOpen(next);
 */
export function useTriggerToggle(isOpen: Ref<boolean>, triggerRef: ElementRef) {
  let suppressReopen = false;

  watch(
    isOpen,
    (open, _previous, onCleanup) => {
      if (!open) return;
      const handlePointerDown = (event: PointerEvent) => {
        if (!unrefElement(triggerRef)?.contains(event.target as Node)) return;
        suppressReopen = true;
        // Safety valve: only the very next open within this click may be
        // swallowed; never leave a stale suppression behind.
        setTimeout(() => {
          suppressReopen = false;
        }, 400);
      };
      document.addEventListener('pointerdown', handlePointerDown, true);
      onCleanup(() => document.removeEventListener('pointerdown', handlePointerDown, true));
    },
    { immediate: true },
  );

  return (next: boolean) => {
    if (next && suppressReopen) {
      suppressReopen = false;
      return false;
    }
    return true;
  };
}
