import { computed, ref, shallowRef, watch, type Ref } from 'vue';
import { unrefElement, useEventListener } from '@vueuse/core';
import type { MaybeElementRef } from '@vueuse/core';
import { isKeyboardModality } from './modality';

export interface FocusRingOptions {
  /** Track any focus inside the element (the element itself or a descendant). Default true. */
  within?: boolean;
}

/**
 * The Vue counterpart of React Aria's `useFocusRing`: tells whether the
 * element (or, with `within`, anything inside it) is focused, and whether that
 * focus should show a ring — i.e. it did not arrive through a pointer press.
 *
 * While the ring is visible the element carries `data-focus-visible`, so the
 * upstream class recipes `data-[focus-visible]:ring-2 …` keep working for
 * elements that are not natively focusable (menu rows, listbox options,
 * checkbox glyphs).
 *
 *   const { isFocusVisible } = useFocusRing(root);
 *   <div ref="root" :class="isFocusVisible && 'ring-2'" />
 */
export function useFocusRing(target: MaybeElementRef, options: FocusRingOptions = {}) {
  const within = options.within ?? true;
  const isFocused = ref(false);
  const isFocusVisible = ref(false);
  const element = shallowRef<HTMLElement | null>(null);

  watch(
    () => unrefElement(target),
    (node) => {
      element.value = (node as HTMLElement | null) ?? null;
      if (!node) {
        isFocused.value = false;
        isFocusVisible.value = false;
      }
    },
    { immediate: true, flush: 'sync' },
  );

  useEventListener(
    () => (typeof document === 'undefined' ? null : document),
    'focusin',
    (event) => {
      const node = element.value;
      if (!node) return;
      const targetNode = event.target as Node | null;
      if (!targetNode || !(within ? node.contains(targetNode) : node === targetNode)) return;
      isFocused.value = true;
      isFocusVisible.value = isKeyboardModality() || (node.matches?.(':focus-visible') ?? false);
    },
    { capture: true },
  );

  useEventListener(
    () => (typeof document === 'undefined' ? null : document),
    'focusout',
    (event: FocusEvent) => {
      const node = element.value;
      if (!node) return;
      const next = event.relatedTarget as Node | null;
      if (next && node.contains(next)) return;
      isFocused.value = false;
      isFocusVisible.value = false;
    },
    { capture: true },
  );

  // A pointer press while the element stays focused (e.g. clicking a focused row again) hides the ring
  useEventListener(
    () => (typeof document === 'undefined' ? null : document),
    'pointerdown',
    () => {
      if (isFocused.value && !isKeyboardModality()) isFocusVisible.value = false;
    },
    { capture: true },
  );

  watch(
    isFocusVisible,
    (visible) => {
      const node = element.value;
      if (!node) return;
      if (visible) node.setAttribute('data-focus-visible', '');
      else node.removeAttribute('data-focus-visible');
    },
    { flush: 'post' },
  );

  return { isFocused, isFocusVisible };
}
