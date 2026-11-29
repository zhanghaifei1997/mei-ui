/**
 * Interaction modality: was the last thing the user did a key press or a pointer press?
 *
 * React Aria tracks this to decide whether a focus ring is shown: focus that
 * arrives by keyboard (or programmatically, with no pointer interaction in
 * between) shows a ring, focus that follows a pointer press does not. Native
 * `:focus-visible` gives the same answer for natively focusable elements; this
 * covers roving-focus items and custom glyphs that need the answer in JS.
 */
export type Modality = 'keyboard' | 'pointer' | null;

let modality: Modality = null;
let listening = false;

function listen() {
  if (listening || typeof document === 'undefined') return;
  listening = true;
  document.addEventListener(
    'keydown',
    (event) => {
      // Modifier-only presses do not move focus; Tab, arrows, Enter, Space and typing do
      if (event.key === 'Tab' || event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ' || event.key.length === 1) {
        modality = 'keyboard';
      }
    },
    true,
  );
  const pointer = () => {
    modality = 'pointer';
  };
  document.addEventListener('pointerdown', pointer, true);
  document.addEventListener('mousedown', pointer, true);
  document.addEventListener('touchstart', pointer, true);
}

/** The modality of the most recent interaction, or `null` before any. */
export function getInteractionModality(): Modality {
  listen();
  return modality;
}

/** True unless the last interaction was a pointer press. */
export function isKeyboardModality(): boolean {
  listen();
  return modality !== 'pointer';
}
