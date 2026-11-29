import { cloneVNode, Comment, Fragment, getCurrentInstance, isVNode, Text, type ComponentPublicInstance, type VNode, type VNodeProps } from 'vue';

/**
 * BoardUI's trigger components follow React Aria: the default slot holds the
 * trigger first, then the overlay.
 *
 *   <MeiPopoverTrigger>
 *     <MeiButton variant="secondary">Share</MeiButton>
 *     <MeiPopover>…</MeiPopover>
 *   </MeiPopoverTrigger>
 *
 * Vue cannot reach into rendered children the way React can, so this splits
 * the slot vnodes: the first element or component vnode is the trigger, the
 * rest are rendered after it. The trigger is cloned with the extra props
 * (handlers, `ref`, `aria-*`); a component trigger forwards them to its root
 * element through attribute fall-through, exactly like React Aria's
 * `Pressable` wrapping any button that spreads its props.
 */

export interface TriggerSplit {
  trigger: VNode | null;
  rest: VNode[];
}

/** Whether a vnode can carry the trigger role: an element or a component. */
export function isTriggerCandidate(vnode: VNode): boolean {
  if (vnode.type === Comment || vnode.type === Text) return false;
  if (vnode.type === Fragment) return false;
  return typeof vnode.type === 'object' || typeof vnode.type === 'function' || typeof vnode.type === 'string';
}

/** Split a slot's vnodes into the trigger and everything after it. */
export function splitTriggerSlot(vnodes: VNode[]): TriggerSplit {
  const index = vnodes.findIndex(isTriggerCandidate);
  if (index < 0) return { trigger: null, rest: [] };
  return { trigger: vnodes[index] ?? null, rest: vnodes.slice(index + 1) };
}

/**
 * The DOM element behind a template ref that may point at a component. A
 * component whose root is a fragment (a trigger component that renders the
 * trigger first and its overlay after it) reports the fragment's start anchor
 * as `$el`; the element that anchor leads into is the one wanted.
 */
export function unwrapElement(value: unknown): HTMLElement | null {
  if (value instanceof HTMLElement) return value;
  const instance = value as ComponentPublicInstance | null | undefined;
  const el = instance?.$el;
  if (el instanceof HTMLElement) return el;
  // A fragment's start anchor is an empty text node; `nextElementSibling` is what it leads into
  const next = el instanceof Node ? (el as Element).nextElementSibling : null;
  return next instanceof HTMLElement ? next : null;
}

/**
 * Clone the trigger vnode with extra props. Listeners passed here are merged
 * with any the trigger already has (they run after the trigger's own).
 *
 * Must be called from inside a render function, never from a `computed`:
 * Vue resolves a vnode's `ref` against the component that is rendering, and
 * before it re-runs a component it refreshes that component's dirty
 * computeds *outside* the render — a clone made there gets a ref without an
 * owner ("Missing ref owner context"), the trigger element is never reported
 * back, and the overlay has nothing to anchor to.
 */
export function withTriggerProps(trigger: VNode, props: VNodeProps & Record<string, unknown>): VNode {
  if (props.ref && getCurrentInstance() === null) {
    console.warn('[MeiUI] withTriggerProps() ran outside a render function; the trigger ref will not attach. Call it from the template, not from a computed.');
  }
  return cloneVNode(trigger, props, true);
}
