import { ref, shallowRef, watch } from 'vue';
import { unrefElement, useEventListener } from '@vueuse/core';
import type { MaybeElementRef } from '@vueuse/core';

/**
 * The Vue counterpart of React Aria's `useHover`: is the pointer over the
 * element? Touch contact does not count as hover. While hovered the element
 * carries `data-hovered`, matching React Aria's attribute.
 */
export function useHover(target: MaybeElementRef) {
  const isHovered = ref(false);
  const element = shallowRef<HTMLElement | null>(null);

  watch(
    () => unrefElement(target),
    (node) => {
      element.value = (node as HTMLElement | null) ?? null;
    },
    { immediate: true, flush: 'sync' },
  );

  useEventListener(
    element,
    'pointerenter',
    (event) => {
      if (event.pointerType === 'touch') return;
      isHovered.value = true;
    },
    { passive: true },
  );

  const leave = (event: PointerEvent) => {
    if (event.pointerType === 'touch') return;
    isHovered.value = false;
  };
  useEventListener(element, 'pointerleave', leave, { passive: true });
  useEventListener(element, 'pointercancel', leave, { passive: true });

  watch(
    isHovered,
    (hovered) => {
      const node = element.value;
      if (!node) return;
      if (hovered) node.setAttribute('data-hovered', '');
      else node.removeAttribute('data-hovered');
    },
    { flush: 'post' },
  );

  return { isHovered };
}
