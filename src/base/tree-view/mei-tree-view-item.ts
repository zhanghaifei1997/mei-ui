import { defineComponent, type ComponentCustomProps, type PropType } from 'vue';
import type { IconComponent } from '@/icons/create-icon';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { useTree } from './tree-view-context';

/**
 * Ported from BoardUI `components/base/tree-view/tree-view.tsx` (`TreeViewItem`, MIT).
 *
 * One item of a MeiTreeView. It is declarative: the tree reads its props and
 * its nested MeiTreeViewItems off the slot and draws the rows itself, so it
 * renders nothing on its own (and warns if it is used outside a tree).
 *
 *   <MeiTreeViewItem id="src" label="src" :default-expanded="true">
 *     <MeiTreeViewItem id="src/app" label="app.tsx" trailing-content="12 KB" />
 *   </MeiTreeViewItem>
 */
export interface TreeViewItemProps {
  /** Stable, unique id: what selection and `expandedKeys` refer to. */
  id: ListKey;
  /** Visible label, also used for accessible naming and typeahead by default. */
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
}

export const MeiTreeViewItem = defineComponent({
  name: 'MeiTreeViewItem',
  inheritAttrs: false,
  props: {
    id: { type: [String, Number], required: true },
    label: { type: String, required: true },
    textValue: String,
    // `null` accepts any type, so a component or `null` both fit
    icon: { type: null as unknown as PropType<IconComponent | null>, default: undefined },
    expandedIcon: { type: null as unknown as PropType<IconComponent>, default: undefined },
    iconClassName: String,
    trailingContent: [String, Number],
    isDisabled: Boolean,
    defaultExpanded: Boolean,
  },
  setup() {
    if (!useTree()) {
      console.warn('[MeiUI] MeiTreeViewItem only works inside a MeiTreeView.');
    }
    return () => null;
  },
});

export type TreeViewItemPropsWithAttrs = TreeViewItemProps & ComponentCustomProps;
