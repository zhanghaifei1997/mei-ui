<script lang="ts">
/**
 * Ported from BoardUI `components/base/context-menu/context-menu.tsx` (`ContextMenuSubmenu`,
 * `ContextMenuSection`, `ContextMenuSeparator`, MIT).
 *
 *   <MeiContextMenuSubmenu label="移动到" :icon="RiFolderTransferLine">
 *     <MeiContextMenuItem id="move-inbox">收件箱</MeiContextMenuItem>
 *   </MeiContextMenuSubmenu>
 */
export interface ContextMenuSubmenuProps {
  /** The row that opens the submenu. */
  label?: string;
  icon?: IconComponent;
  /** Typeahead text when the label is not a string. */
  textValue?: string;
  isDisabled?: boolean;
  /** Classes on the submenu panel. */
  className?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import { ContextMenuPortal, ContextMenuSub, ContextMenuSubContent } from 'reka-ui';
import { cx } from '@/utils/cx';
import { useIslandRoot, useRekaPortal } from '@/aria/island';
import { useOverlayMotion } from '@/aria/motion';
import { useScrollFade } from '@/foundations/scroll-fade/use-scroll-fade';
import MeiScrollFade from '@/foundations/scroll-fade/mei-scroll-fade.vue';
import type { IconComponent } from '@/icons/create-icon';
import MeiContextMenuItem from './mei-context-menu-item.vue';
import { CONTEXT_MENU_LIST, CONTEXT_MENU_PANEL } from './context-menu-styles';

defineOptions({ name: 'MeiContextMenuSubmenu', inheritAttrs: false });

const props = withDefaults(defineProps<ContextMenuSubmenuProps>(), { isDisabled: false });
const attrs = useAttrs();

// Reka reports the submenu's open state back through v-model, so the panel can play its motion
const open = ref(false);
const island = useIslandRoot();
const portal = useRekaPortal();
const fade = useScrollFade();
const motion = useOverlayMotion(open, { exitMs: 150 });

const classes = computed(() =>
  cx('mei-ui mei-island', island.class.value, CONTEXT_MENU_PANEL, motion.holdClass.value, (attrs.class as string | undefined) ?? props.className),
);
const style = computed(() => ({
  ...island.style.value,
  '--mei-trigger-anchor-point': 'var(--reka-popper-transform-origin)',
  ...motion.holdStyle.value,
}));
</script>

<template>
  <ContextMenuSub v-model:open="open">
    <MeiContextMenuItem submenu :icon="props.icon" :text-value="props.textValue" :is-disabled="props.isDisabled">
      <slot name="label">{{ props.label }}</slot>
    </MeiContextMenuItem>
    <ContextMenuPortal v-bind="portal">
      <!-- 9px clears the parent's padding and border for a 4px gap; -5px lines
           the first row up with the row that opened it. -->
      <ContextMenuSubContent
        v-bind="island.data.value"
        :class="classes"
        :style="style"
        :data-entering="motion.entering.value || undefined"
        :data-exiting="motion.exiting.value || undefined"
        data-context-menu
        :side-offset="9"
        :align-offset="-5"
        loop
      >
        <div role="none" class="relative flex min-h-0 flex-col">
          <div role="none" :class="CONTEXT_MENU_LIST" @scroll="fade.onScroll"><slot /></div>
          <MeiScrollFade :progress="fade.progress.value" />
        </div>
      </ContextMenuSubContent>
    </ContextMenuPortal>
  </ContextMenuSub>
</template>
