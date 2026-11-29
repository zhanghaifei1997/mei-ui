<script lang="ts">
/**
 * Ported from BoardUI `components/base/tree-view/tree-view.tsx` (`TreeView`, MIT).
 *
 * A tree for nested folders and structured content: expansion, selection,
 * typeahead and keyboard navigation, with connected trunks and curved
 * branches beside nested rows. Give it an `aria-label` (or `aria-labelledby`)
 * and stable, unique item ids.
 *
 *   <MeiTreeView v-model="selected" aria-label="文件" :default-expanded-keys="['src']">
 *     <MeiTreeViewItem id="src" label="src">
 *       <MeiTreeViewItem id="src/app" label="app.vue" trailing-content="2 KB" />
 *     </MeiTreeViewItem>
 *   </MeiTreeView>
 *
 *   <MeiTreeView :items="nodes" selection-mode="multiple" v-model="selected" />
 *
 * Medium rows are 36px tall (`size="md"`, the default); small rows are 32px.
 * `showGuides` (on by default) draws the trunks and branches. The tree grows
 * with its content, leaving scrolling to the enclosing page.
 *
 * Keys: Arrow Down / Up move between rows, Arrow Right opens a branch or goes
 * to its first child, Arrow Left closes a branch or returns to its parent,
 * Home / End jump, Enter / Space select, and typing finds a row by its label.
 * `v-model` is the set of selected keys (`v-model:expanded-keys` the open
 * ones). The tree grows with its content, leaving scrolling to the page.
 */
export interface TreeViewProps {
  /** Medium rows are 36px tall; small rows are 32px. */
  size?: 'sm' | 'md';
  /** Show connected trunks and curved branches beside nested rows. Default true. */
  showGuides?: boolean;
  selectionMode?: TreeSelectionMode;
  /** Controlled selected keys (`v-model`). */
  modelValue?: Iterable<ListKey>;
  selectedKeys?: Iterable<ListKey>;
  defaultSelectedKeys?: Iterable<ListKey>;
  /** Controlled expanded keys (`v-model:expanded-keys`). */
  expandedKeys?: Iterable<ListKey>;
  defaultExpandedKeys?: Iterable<ListKey>;
  /** The tree from data, instead of nested MeiTreeViewItems. */
  items?: TreeNode[];
  /** Shown when there are no items. Default "暂无数据". */
  emptyState?: string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useAttrs, watch, type VNode } from 'vue';
import { cx } from '@/utils/cx';
import { slotVNodes } from '@/utils/vnode';
import type { ListKey } from '@/aria/listbox/list-navigation';
import MeiTreeRow from './mei-tree-row.vue';
import { MeiTreeViewItem } from './mei-tree-view-item';
import { flattenItems, provideTree, type TreeFlatNode, type TreeItemLike, type TreeSelectionMode, type TreeNode } from './tree-view-context';

defineOptions({ name: 'MeiTreeView', inheritAttrs: false });

const props = withDefaults(defineProps<TreeViewProps>(), { size: 'md', showGuides: true, selectionMode: 'single', emptyState: '暂无数据' });
const emit = defineEmits<{
  'update:modelValue': [keys: Set<ListKey>];
  selectionChange: [keys: Set<ListKey>];
  'update:expandedKeys': [keys: Set<ListKey>];
  expandedChange: [keys: Set<ListKey>];
}>();
const attrs = useAttrs();
const slots = defineSlots<{ default?: () => unknown }>();

const toSet = (keys: Iterable<ListKey> | undefined) => new Set<ListKey>(keys ?? []);

/* The flat list of every item, in tree order, walked from the slot or `items`.
   Items are declarative (like React Aria's collections): only what they
   declare is read, so they never mount. */
const itemVnodes = (nodes: VNode[]) => nodes.filter((node) => node.type === MeiTreeViewItem);
const slotItems = (vnode: VNode): VNode[] => slotVNodes((vnode.children as { default?: () => unknown } | undefined)?.default);

/** A MeiTreeViewItem vnode's props, in the shape `flattenItems` reads. */
const fromVnodes = (nodes: VNode[]): TreeItemLike[] =>
  itemVnodes(nodes).map((vnode) => {
    const p = vnode.props ?? {};
    return {
      id: p.id as ListKey,
      label: p.label as string,
      textValue: p.textValue as string | undefined,
      icon: p.icon as TreeItemLike['icon'],
      expandedIcon: p.expandedIcon ?? p['expanded-icon'],
      iconClassName: p.iconClassName ?? p['icon-class-name'],
      trailingContent: p.trailingContent ?? p['trailing-content'],
      isDisabled: p.isDisabled ?? p['is-disabled'],
      defaultExpanded: p.defaultExpanded ?? p['default-expanded'],
      children: fromVnodes(slotItems(vnode)),
    };
  });

const flat = computed(() => {
  const out: TreeFlatNode[] = [];
  const defaults: ListKey[] = [];
  const items = props.items ? (props.items as TreeItemLike[]) : fromVnodes(slotVNodes(slots.default));
  flattenItems(items, (item) => item.children ?? [], 1, null, [], out, defaults);
  return { nodes: out, defaults };
});

// Selection and expansion live here unless the consumer controls them
const innerSelected = ref<Set<ListKey>>(toSet(props.defaultSelectedKeys));
const selected = computed<Set<ListKey>>(() =>
  props.modelValue !== undefined || props.selectedKeys !== undefined ? toSet(props.modelValue ?? props.selectedKeys) : innerSelected.value,
);
const innerExpanded = ref<Set<ListKey>>(toSet(props.defaultExpandedKeys));
const expanded = computed<Set<ListKey>>(() => (props.expandedKeys !== undefined ? toSet(props.expandedKeys) : innerExpanded.value));

// Items that start expanded, from `defaultExpanded` on the item itself
watch(
  () => flat.value.defaults,
  (defaults) => {
    if (props.expandedKeys !== undefined) return;
    const next = new Set(innerExpanded.value);
    for (const key of defaults) next.add(key);
    innerExpanded.value = next;
  },
  { immediate: true },
);

const selectionMode = computed<TreeSelectionMode>(() => props.selectionMode);

const select = (key: ListKey) => {
  if (props.selectionMode === 'none') return;
  const next = new Set(props.selectionMode === 'single' ? [] : selected.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  innerSelected.value = next;
  emit('update:modelValue', next);
  emit('selectionChange', next);
};
const toggleExpanded = (key: ListKey) => {
  const next = new Set(expanded.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  innerExpanded.value = next;
  emit('update:expandedKeys', next);
  emit('expandedChange', next);
};

// A node shows when every one of its ancestors is expanded
const visible = computed(() => {
  const out: TreeFlatNode[] = [];
  const open = new Map<ListKey, boolean>();
  for (const node of flat.value.nodes) {
    const shown = node.parentKey === null || open.get(node.parentKey) === true;
    open.set(node.key, shown && expanded.value.has(node.key));
    if (shown) out.push(node);
  }
  return out;
});
const isEmpty = computed(() => flat.value.nodes.length === 0);

const focusedKey = ref<ListKey | null>(null);
const setFocusedKey = (key: ListKey) => {
  focusedKey.value = key;
};
// The first row is the one Tab lands on, and focus never stays on a hidden row
watch(
  [visible, focusedKey],
  () => {
    const shown = visible.value.some((node) => node.key === focusedKey.value);
    if (!shown) focusedKey.value = visible.value[0]?.key ?? null;
  },
  { immediate: true, flush: 'post' },
);

provideTree({
  size: computed(() => props.size),
  selectionMode,
  isExpanded: (key) => expanded.value.has(key),
  isSelected: (key) => selected.value.has(key),
  focusedKey,
  setFocusedKey,
  toggleExpanded,
  select,
});

const rootRef = ref<HTMLElement | null>(null);
const rowElement = (key: ListKey) =>
  Array.from(rootRef.value?.querySelectorAll<HTMLElement>('[role="row"]') ?? []).find(
    (row) => row.dataset.key === String(key) && !row.closest('.mei-tree-leave-active'),
  );
const focusKey = async (key: ListKey) => {
  focusedKey.value = key;
  // The row may not exist yet (its branch is opening in this very key press)
  await nextTick();
  rowElement(key)?.focus();
};

/* Keyboard navigation. The chevron button inside a row handles its own keys. */
const enabledRows = computed(() => visible.value.filter((node) => !node.isDisabled));
const indexOf = (key: ListKey) => enabledRows.value.findIndex((node) => node.key === key);
const expandForward = (node: TreeFlatNode) => {
  // An already-expanded branch goes to its first enabled descendant
  const all = visible.value;
  const start = all.findIndex((item) => item.key === node.key);
  for (let index = start + 1; index < all.length; index += 1) {
    const child = all[index];
    if (!child || child.level <= node.level) break;
    if (!child.isDisabled) {
      focusKey(child.key);
      return;
    }
  }
};

let typed = '';
let typedTimer: ReturnType<typeof setTimeout> | undefined;
const typeahead = (char: string, node: TreeFlatNode) => {
  typed += char;
  clearTimeout(typedTimer);
  typedTimer = setTimeout(() => (typed = ''), 600);
  const rows = enabledRows.value;
  const from = indexOf(node.key);
  for (let step = 1; step <= rows.length; step += 1) {
    const candidate = rows[(from + step) % rows.length];
    if (candidate && candidate.textValue.toLowerCase().startsWith(typed.toLowerCase())) {
      focusKey(candidate.key);
      return;
    }
  }
};
onBeforeUnmount(() => clearTimeout(typedTimer));

const onKeydown = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement;
  const row = target.closest<HTMLElement>('[role="row"]');
  const key = row?.dataset.key;
  const node = key === undefined ? undefined : visible.value.find((item) => String(item.key) === key);
  if (!node) return;
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  switch (event.key) {
    case 'ArrowDown': {
      event.preventDefault();
      const next = enabledRows.value[indexOf(node.key) + 1];
      if (next) focusKey(next.key);
      break;
    }
    case 'ArrowUp': {
      event.preventDefault();
      const previous = enabledRows.value[indexOf(node.key) - 1];
      if (previous) focusKey(previous.key);
      break;
    }
    case 'ArrowRight': {
      event.preventDefault();
      if (event.defaultPrevented) return;
      if (!node.hasChildren) return;
      if (expanded.value.has(node.key)) expandForward(node);
      else toggleExpanded(node.key);
      break;
    }
    case 'ArrowLeft': {
      event.preventDefault();
      if (node.hasChildren && expanded.value.has(node.key)) toggleExpanded(node.key);
      else if (node.parentKey !== null) focusKey(node.parentKey);
      break;
    }
    case 'Home': {
      event.preventDefault();
      if (enabledRows.value[0]) focusKey(enabledRows.value[0].key);
      break;
    }
    case 'End': {
      event.preventDefault();
      const last = enabledRows.value[enabledRows.value.length - 1];
      if (last) focusKey(last.key);
      break;
    }
    case ' ':
    case 'Enter': {
      if (target.closest('button, a, input')) return;
      event.preventDefault();
      if (!node.isDisabled) select(node.key);
      break;
    }
    default: {
      if (event.key.length === 1 && !node.isDisabled) typeahead(event.key, node);
    }
  }
};

const classes = computed(() =>
  cx(
    'bui-tree-view group/tree-view flex w-full min-w-0 flex-col gap-0 rounded-3xl border border-border-button-default bg-background-primary-default p-2 outline-none',
    'data-[empty]:px-4 data-[empty]:py-8 data-[empty]:text-center data-[empty]:text-body-regular data-[empty]:text-text-tertiary',
    'data-[focus-visible]:ring-2 data-[focus-visible]:ring-border-focus-ring',
    attrs.class as string | undefined,
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div
    ref="rootRef"
    v-bind="restAttrs"
    role="treegrid"
    :data-size="props.size"
    :data-show-guides="props.showGuides"
    :data-empty="isEmpty || undefined"
    :aria-multiselectable="props.selectionMode === 'multiple' || undefined"
    :class="classes"
    @keydown="onKeydown"
  >
    <!-- Rows unfold when their branch opens and fold away when it closes -->
    <TransitionGroup name="mei-tree">
      <MeiTreeRow v-for="node in visible" :key="node.key" :node="node" />
    </TransitionGroup>
    <span v-if="isEmpty">{{ props.emptyState }}</span>
  </div>
</template>
