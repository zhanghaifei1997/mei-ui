<script lang="ts">
/**
 * Ported from BoardUI `components/base/dropdown/dropdown.tsx` (`DropdownPopover`, MIT).
 *
 * The menu panel: white, 1px border/button/default, radius 16, p 10,
 * shadow/dropdown, with the menu family's 150ms fade + scale-95 + 2px blur
 * motion. The slot receives `close` so rows can dismiss the menu.
 *
 *   <MeiDropdownPopover aria-label="Actions" placement="bottom start" variant="compact">
 *     <template #default="{ close }"><MeiDropdownItem @select="close">…</MeiDropdownItem></template>
 *   </MeiDropdownPopover>
 *
 * `variant="compact"` is BoardUI's compact dropdown, the one Select opens
 * and the sidebar's account menu wears: a 14px panel at 4px padding over
 * px-2 py-1.5 rows. Rows, group labels and dividers inside it tighten to match.
 */
export interface DropdownPopoverProps {
  /** Accessible name of the dialog. */
  ariaLabel?: string;
  placement?: OverlayPlacement;
  offset?: number;
  crossOffset?: number;
  /** Extra classes on the panel — e.g. a width override (default w-[266px]). */
  panelClassName?: string;
  /** Classes on the inner dialog (the flex column), e.g. gap between groups. */
  dialogClassName?: string;
  variant?: DropdownVariant;
}
</script>

<script setup lang="ts">
import { computed, provide, ref, toRef, useAttrs, watch } from 'vue';
import { cx } from '@/utils/cx';
import MeiFloatingPanel from '@/aria/floating/mei-floating-panel.vue';
import type { OverlayPlacement } from '@/aria/floating';
import { provideDropdownVariant, useDropdown } from './dropdown-context';
import type { DropdownVariant } from './dropdown-context';
import { MENU_POPOVER_COMPACT, MENU_POPOVER_SURFACE, MENU_POPOVER_WIDTH } from './menu-styles';

defineOptions({ name: 'MeiDropdownPopover', inheritAttrs: false });

const props = withDefaults(defineProps<DropdownPopoverProps>(), {
  placement: 'bottom start',
  offset: 4,
  crossOffset: 0,
  variant: 'comfortable',
});
const attrs = useAttrs();
const slots = defineSlots<{ default?: (props: { close: () => void }) => unknown }>();

const dropdown = useDropdown();
if (!dropdown) throw new Error('MeiDropdownPopover must be inside a MeiDropdown');

const variant = toRef(props, 'variant');
provideDropdownVariant(variant);

const panel = ref<InstanceType<typeof MeiFloatingPanel> | null>(null);
// Hand the positioned element to the dropdown for outside-press dismissal
watch(
  () => panel.value?.floating ?? null,
  (element) => {
    dropdown.panel.value = element ?? null;
  },
  { flush: 'post' },
);

const close = () => dropdown.setOpen(false);

const classes = computed(() =>
  cx(
    MENU_POPOVER_WIDTH,
    MENU_POPOVER_SURFACE,
    props.variant === 'compact' && MENU_POPOVER_COMPACT,
    (attrs.class as string | undefined) ?? props.panelClassName,
  ),
);
const dialogClasses = computed(() => cx('flex flex-col gap-1 outline-none', props.dialogClassName));
</script>

<template>
  <MeiFloatingPanel
    ref="panel"
    :open="dropdown.isOpen.value"
    :placement="props.placement"
    :offset="props.offset"
    :cross-offset="props.crossOffset"
    :exit-ms="150"
    :id="dropdown.popoverId"
    :class="classes"
    auto-focus
    @dismiss="close"
  >
    <div role="dialog" :aria-label="props.ariaLabel" tabindex="-1" :class="dialogClasses">
      <slot :close="close" />
    </div>
  </MeiFloatingPanel>
</template>
