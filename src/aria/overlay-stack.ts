/**
 * Stack of the overlays that are open, in opening order. Escape should close
 * only the topmost one (a menu inside a dialog closes first, the dialog only
 * on the next press), so every overlay asks here before reacting.
 */
const stack: symbol[] = [];

/** Registers an overlay as open and returns the token used to address it. */
export function pushOverlay(): symbol {
  const token = Symbol('overlay');
  stack.push(token);
  return token;
}

export function removeOverlay(token: symbol) {
  const index = stack.lastIndexOf(token);
  if (index >= 0) stack.splice(index, 1);
}

/** Whether this overlay is the one Escape should act on. */
export function isTopOverlay(token: symbol): boolean {
  return stack[stack.length - 1] === token;
}
