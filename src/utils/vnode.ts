import { Comment, Fragment, isVNode, Text, type VNode } from 'vue';

/**
 * Render a slot to the vnodes that matter: fragments are flattened (a `v-for`
 * in the consumer's template must not count as one child), comments and
 * whitespace-only text nodes are dropped.
 *
 * Components that number or separate their children (Breadcrumb, Carousel)
 * read their default slot through this, mirroring React's
 * `Children.toArray(children).filter(isValidElement)`.
 */
export function slotVNodes(slot: (() => unknown) | undefined): VNode[] {
  const out: VNode[] = [];
  const walk = (nodes: unknown[]) => {
    for (const node of nodes) {
      if (!isVNode(node)) continue;
      if (node.type === Fragment) {
        walk(node.children as VNode[]);
        continue;
      }
      if (node.type === Comment) continue;
      if (node.type === Text && typeof node.children === 'string' && !node.children.trim()) continue;
      out.push(node);
    }
  };
  if (!slot) return out;
  const rendered = slot();
  walk(Array.isArray(rendered) ? rendered : [rendered]);
  return out;
}

/** Whether a slot renders anything visible (a `v-if` that is off does not count). */
export function hasSlotContent(slot: (() => unknown) | undefined): boolean {
  return slotVNodes(slot).length > 0;
}
