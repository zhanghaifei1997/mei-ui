<script lang="ts">
/**
 * Ported from BoardUI `components/base/tree-view/tree-view.tsx` (`TreeViewItem` row, MIT).
 * Internal: one drawn row of a MeiTreeView. The tree walks its items into flat
 * nodes and renders a row for each visible one.
 */
export interface TreeRowProps {
  node: TreeFlatNode;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { RiArrowRightSLine, RiFileLine, RiFolder3Line, RiFolderOpenLine } from '@/icons/generated/index';
import { MENU_ITEM_ACTIVE } from '@/base/dropdown/menu-styles';
import { useDirection } from '@/foundations/direction/direction';
import { useFocusRing } from '@/aria/focus';
import { useHover } from '@/aria/hover';
import { cx } from '@/utils/cx';
import { useTree, type TreeFlatNode } from './tree-view-context';

defineOptions({ name: 'MeiTreeRow', inheritAttrs: false });

const props = defineProps<TreeRowProps>();
const tree = useTree();
const direction = useDirection();

const rowRef = ref<HTMLElement | null>(null);
const { isHovered } = useHover(rowRef);
const { isFocusVisible } = useFocusRing(rowRef, { within: false });
// React Aria's `isPressed`: the pointer went down on the row and has not left it
const pressed = ref(false);

const node = computed(() => props.node);
const disabled = computed(() => node.value.isDisabled);
const hasChildren = computed(() => node.value.hasChildren);
const isExpanded = computed(() => hasChildren.value && (tree?.isExpanded(node.value.key) ?? false));
const selected = computed(() => tree?.isSelected(node.value.key) ?? false);
const selectable = computed(() => (tree?.selectionMode.value ?? 'none') !== 'none');
const focused = computed(() => tree?.focusedKey.value === node.value.key);

const active = computed(() => (isHovered.value || pressed.value || isFocusVisible.value) && !disabled.value);

const classes = computed(() =>
  cx(
    'relative flex min-h-9 min-w-0 cursor-pointer items-center gap-2 rounded-xl pe-2 text-body-regular text-text-primary outline-none',
    'transition-[background-color,color,box-shadow] duration-150 motion-reduce:transition-none',
    'group-data-[size=sm]/tree-view:min-h-8 group-data-[size=sm]/tree-view:text-body-2-regular',
    active.value && MENU_ITEM_ACTIVE,
    selected.value && MENU_ITEM_ACTIVE,
    isFocusVisible.value && 'ring-2 ring-inset ring-border-focus-ring',
    disabled.value && 'cursor-default text-text-placeholder',
  ),
);
const rowStyle = computed(() => ({ paddingInlineStart: `calc(0.5rem + ${node.value.level - 1} * 1.25rem)` }));

const Icon = computed(() => {
  const n = node.value;
  if (n.icon === null) return null;
  if (isExpanded.value && n.expandedIcon) return n.expandedIcon;
  if (n.icon) return n.icon;
  if (!hasChildren.value) return RiFileLine;
  return isExpanded.value ? RiFolderOpenLine : RiFolder3Line;
});
const iconClasses = computed(() =>
  cx('size-4 shrink-0 opacity-50', hasChildren.value ? 'text-foreground-icon-primary' : 'text-foreground-icon-secondary', node.value.iconClassName),
);
const chevronClasses = computed(() =>
  cx(
    'size-4 opacity-50 transition-transform duration-150 motion-reduce:transition-none',
    isExpanded.value ? 'rotate-90' : direction.value === 'rtl' && 'rotate-180',
  ),
);

/* Guides: `calc(1.125rem + depth * 1.25rem)` is where the trunk of a depth sits. */
const axis = (depth: number) => `calc(1.125rem + ${depth} * 1.25rem)`;
const branchWidth = computed(() => (hasChildren.value ? 12 : 16));
const trunkStyle = (depth: number) => ({ insetInlineStart: axis(depth) });
const branchStyle = computed(() => ({ insetInlineStart: axis(node.value.level - 2), width: `${branchWidth.value}px` }));
const bridgeStyle = computed(() => ({ insetInlineStart: axis(node.value.level - 1), top: 'calc(50% + 8px)' }));
const curvePath = computed(() => `M0.5 0 Q0.5 6 6.5 6 H${branchWidth.value - 0.5}`);

const onRowClick = () => {
  tree?.setFocusedKey(node.value.key);
  if (disabled.value) return;
  if (selectable.value) tree?.select(node.value.key);
  else if (hasChildren.value) tree?.toggleExpanded(node.value.key);
};
const onChevronClick = (event: MouseEvent) => {
  // The chevron belongs to the row; keep that click from selecting it
  event.stopPropagation();
  if (!disabled.value) tree?.toggleExpanded(node.value.key);
};
</script>

<template>
  <div role="presentation" class="relative min-w-0 shrink-0 overflow-hidden px-0 py-px">
    <div
      ref="rowRef"
      role="row"
      :aria-level="node.level"
      :aria-expanded="hasChildren ? isExpanded : undefined"
      :aria-selected="selectable ? selected : undefined"
      :aria-disabled="disabled || undefined"
      :aria-setsize="node.setsize"
      :aria-posinset="node.posinset"
      :data-key="node.key"
      :data-parent-key="node.parentKey ?? undefined"
      :data-level="node.level"
      :tabindex="focused ? 0 : -1"
      :class="classes"
      :style="rowStyle"
      @click="onRowClick"
      @pointerdown="pressed = true"
      @pointerup="pressed = false"
      @pointerleave="pressed = false"
      @pointercancel="pressed = false"
      @focusin="tree && tree.setFocusedKey(node.key)"
    >
      <span
        aria-hidden="true"
        data-tree-view-guides
        class="pointer-events-none absolute inset-0 text-foreground-icon-quaternary group-data-[show-guides=false]/tree-view:hidden"
      >
        <span
          v-for="depth in node.trunks"
          :key="depth"
          data-tree-view-trunk
          class="absolute -inset-y-px w-px bg-current"
          :style="trunkStyle(depth)"
        />
        <span v-if="node.level > 1" data-tree-view-branch class="absolute -inset-y-px" :style="branchStyle">
          <span class="absolute start-0 top-0 w-px bg-current" style="bottom: calc(50% + 6px)" />
          <svg
            :width="branchWidth"
            height="7"
            :viewBox="`0 0 ${branchWidth} 7`"
            fill="none"
            :class="cx('absolute start-0', direction === 'rtl' && '-scale-x-100')"
            style="top: calc(50% - 6px)"
          >
            <path :d="curvePath" stroke="currentColor" stroke-width="1" />
          </svg>
          <span v-if="!node.isLast" data-tree-view-tail class="absolute start-0 bottom-0 w-px bg-current" style="top: calc(50% - 6px)" />
        </span>
        <span v-if="isExpanded" data-tree-view-bridge class="absolute -bottom-px w-px bg-current" :style="bridgeStyle" />
      </span>

      <span role="gridcell" class="relative flex min-w-0 flex-1 items-center gap-2">
        <span class="flex shrink-0 items-center gap-1">
          <button
            v-if="hasChildren"
            type="button"
            :disabled="disabled"
            :aria-label="isExpanded ? '收起' : '展开'"
            class="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-foreground-icon-tertiary outline-none transition-colors hover:text-foreground-icon-primary data-[focus-visible]:ring-2 data-[focus-visible]:ring-border-focus-ring"
            @click="onChevronClick"
          >
            <RiArrowRightSLine aria-hidden="true" :class="chevronClasses" />
          </button>
          <!-- Leaves need less disclosure space. Keep root icons aligned, and pull
               nested leaves in so their branch stays compact. -->
          <span v-else aria-hidden="true" :class="cx('h-5 shrink-0', node.level > 1 ? 'w-2' : 'w-5')" />
          <component :is="Icon" v-if="Icon" aria-hidden="true" :class="iconClasses" />
        </span>
        <span class="min-w-0 flex-1 truncate text-start"><bdi>{{ node.label }}</bdi></span>
        <span v-if="node.trailingContent != null" class="ms-auto shrink-0 text-caption-1-regular text-text-tertiary">
          {{ node.trailingContent }}
        </span>
      </span>
    </div>
  </div>
</template>
