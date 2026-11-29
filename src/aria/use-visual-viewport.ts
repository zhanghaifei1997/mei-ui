import { ref, computed, onMounted, onUnmounted, type ComputedRef } from 'vue';

/**
 * React Aria sizes its modal overlays with `--visual-viewport-height`, the
 * height of the *visual* viewport — the part of the page actually visible,
 * which shrinks when a mobile keyboard or toolbar is open. This tracks it.
 */
export function useVisualViewportHeight() {
  const height = ref(typeof window === 'undefined' ? 0 : read());
  let viewport: VisualViewport | null = null;

  const update = () => {
    height.value = read();
  };

  onMounted(() => {
    viewport = window.visualViewport ?? null;
    update();
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
  });
  onUnmounted(() => {
    viewport?.removeEventListener('resize', update);
    viewport?.removeEventListener('scroll', update);
    window.removeEventListener('resize', update);
  });

  return computed<Record<string, string>>(() => ({ '--mei-visual-viewport-height': `${height.value}px` }));
}

function read(): number {
  if (typeof window === 'undefined') return 0;
  return Math.round(window.visualViewport?.height ?? window.innerHeight);
}
