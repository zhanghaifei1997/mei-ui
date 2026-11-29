/**
 * A polite screen-reader channel, the Vue counterpart of React Aria's
 * `announce()`. Messages are written into a visually hidden live region that is
 * created on first use and reused afterwards.
 */
let region: HTMLElement | null = null;

function getRegion(kind: 'polite' | 'assertive'): HTMLElement {
  if (typeof document === 'undefined') throw new Error('announce() is browser-only');
  if (!region) {
    region = document.createElement('div');
    region.setAttribute('role', 'region');
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    region.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;';
    region.id = 'mei-ui-announcer';
    document.body.appendChild(region);
  }
  if (region.getAttribute('aria-live') !== kind) region.setAttribute('aria-live', kind);
  return region;
}

/**
 * Announce a message to assistive technology. Assertive messages interrupt;
 * polite ones are queued.
 *
 *   announce('Copied to clipboard');
 *   announce('Session expired', 'assertive');
 */
export function announce(message: string, kind: 'polite' | 'assertive' = 'polite'): void {
  if (typeof document === 'undefined') return;
  const node = getRegion(kind);
  // Clearing first makes the same message repeatable for screen readers
  node.textContent = '';
  window.setTimeout(() => {
    node.textContent = message;
  }, 20);
}
