import { computed, inject, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import type { IconComponent } from '@/icons/create-icon';
import type { ListKey } from '@/aria/listbox/list-navigation';

export type TreeSelectionMode = 'none' | 'single' | 'multiple';

/**
 * A node of the tree, flattened: what the tree knows about one row once the
 * nested MeiTreeViewItems (or `items`) have been walked.
 */
export interface TreeFlatNode {
  key: ListKey;
  label: string;
  /** The text typeahead matches on. */
  textValue: string;
  /** 1 for a root item. */
  level: number;
  hasChildren: boolean;
  parentKey: ListKey | null;
  /** 1-based position among its siblings. */
  posinset: number;
  setsize: number;
  /** The last of its siblings: its elbow has no tail below it. */
  isLast: boolean;
  /**
   * Depths at which an outer trunk runs past this row: each is set by an
   * ancestor that still has a sibling to come, which keeps the line connected
   * through an expanded subtree.
   */
  trunks: number[];
  icon: IconComponent | null | undefined;
  expandedIcon: IconComponent | undefined;
  iconClassName: string | undefined;
  trailingContent: string | number | undefined;
  isDisabled: boolean;
}

/** A node of the `items` prop. */
export interface TreeNode {
  id: ListKey;
  label: string;
  textValue?: string;
  /** Defaults to a folder for branches and a file for leaves. `null` hides it. */
  icon?: IconComponent | null;
  /** Optional replacement icon while a branch is open. */
  expandedIcon?: IconComponent;
  iconClassName?: string;
  /** Optional metadata or a badge at the end of the row. */
  trailingContent?: string | number;
  isDisabled?: boolean;
  defaultExpanded?: boolean;
  children?: TreeNode[];
}

/** What a MeiTreeView shares with its rows. */
export interface TreeContextValue {
  size: ComputedRef<'sm' | 'md'>;
  selectionMode: ComputedRef<TreeSelectionMode>;
  isExpanded: (key: ListKey) => boolean;
  isSelected: (key: ListKey) => boolean;
  focusedKey: Ref<ListKey | null>;
  setFocusedKey: (key: ListKey) => void;
  toggleExpanded: (key: ListKey) => void;
  select: (key: ListKey) => void;
}

export const TreeContextKey: InjectionKey<TreeContextValue> = Symbol('MeiTreeView');

export function provideTree(context: TreeContextValue) {
  provide(TreeContextKey, context);
}

export function useTree(): TreeContextValue | null {
  return inject(TreeContextKey, null);
}

/** What a tree item declares — the same fields on a MeiTreeViewItem and on an `items` entry. */
export interface TreeItemLike {
  id?: ListKey;
  label?: string;
  textValue?: string;
  icon?: IconComponent | null;
  expandedIcon?: IconComponent;
  iconClassName?: string;
  trailingContent?: string | number;
  isDisabled?: boolean | '' | 'true' | 'false';
  defaultExpanded?: boolean | '' | 'true' | 'false';
  children?: TreeItemLike[];
}

const truthy = (value: unknown) => value === true || value === '' || value === 'true';

/**
 * Walk a list of siblings and their children into flat nodes, collecting the
 * keys that start expanded. `inheritedTrunks` are the trunk depths the parent
 * already carries.
 */
export function flattenItems(
  items: TreeItemLike[],
  childrenOf: (item: TreeItemLike) => TreeItemLike[],
  level: number,
  parentKey: ListKey | null,
  inheritedTrunks: number[],
  out: TreeFlatNode[],
  defaults: ListKey[],
): void {
  const setsize = items.length;
  items.forEach((item, index) => {
    const key = item.id as ListKey;
    const children = childrenOf(item);
    const isLast = index === setsize - 1;
    if (truthy(item.defaultExpanded)) defaults.push(key);
    out.push({
      key,
      label: String(item.label ?? ''),
      textValue: String(item.textValue ?? item.label ?? ''),
      icon: item.icon,
      expandedIcon: item.expandedIcon,
      iconClassName: item.iconClassName,
      trailingContent: item.trailingContent,
      isDisabled: truthy(item.isDisabled),
      level,
      hasChildren: children.length > 0,
      parentKey,
      posinset: index + 1,
      setsize,
      isLast,
      trunks: [...inheritedTrunks],
    });
    // A descendant carries an outer trunk only when this item is itself nested
    // and has a sibling still to come.
    const childTrunks = [...inheritedTrunks, ...(level > 1 && !isLast ? [level - 2] : [])];
    flattenItems(children, childrenOf, level + 1, key, childTrunks, out, defaults);
  });
}
