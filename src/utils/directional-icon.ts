// 直接从各自的模块导入，不经图标桶文件（generated/index.ts）：桶文件可达就等于全部图标可达
import { RiArrowLeftLine } from '../icons/generated/arrow-left-line';
import { RiArrowLeftSLine } from '../icons/generated/arrow-left-s-line';
import { RiArrowRightLine } from '../icons/generated/arrow-right-line';
import { RiArrowRightSLine } from '../icons/generated/arrow-right-s-line';
import { RiSidebarFoldLine } from '../icons/generated/sidebar-fold-line';
import { RiSidebarUnfoldLine } from '../icons/generated/sidebar-unfold-line';
import type { IconComponent } from '../icons/create-icon';

/** Ported from BoardUI `utils/directional-icon.ts` (MIT).
 *  Navigation glyphs mirror; logos, media controls and trend arrows do not. */
const directionalIcons: ReadonlySet<unknown> = new Set<unknown>([
  RiArrowLeftLine, RiArrowLeftSLine, RiArrowRightLine, RiArrowRightSLine,
  RiSidebarFoldLine, RiSidebarUnfoldLine,
]);

/** Returns `rtl:rotate-180` for the navigation icons, `undefined` otherwise. */
export function directionalIconClass(icon: unknown): string | undefined {
  return directionalIcons.has(icon) ? 'rtl:rotate-180' : undefined;
}

export type { IconComponent };
