/**
 * Ported from BoardUI 'components/application/data-grid/data-grid.tsx' (MIT).
 * Shared class recipes of the Data Grid's toolbar menus.
 */
import { buttonStyles } from '@/base/buttons/button-styles';
import { cx } from '@/utils/cx';

/** The small secondary icon button that opens a toolbar menu. */
export const GRID_MENU_TRIGGER = cx(buttonStyles.base, buttonStyles.size.small, buttonStyles.iconOnlySize.small, buttonStyles.variant.secondary);

/** Menu rows inside the toolbar's popovers, tighter than a dropdown's. */
export const COMPACT_MENU_ITEM = 'px-2 py-1.5 text-body-regular';

/** A quiet text button that only shows its surface on hover. */
export const NEUTRAL_BUTTON =
  'bg-transparent text-text-secondary hover:bg-background-secondary-hover active:bg-background-secondary-hover disabled:bg-transparent disabled:text-text-tertiary';
