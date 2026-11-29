<script lang="ts">
/**
 * Ported from BoardUI `components/base/context-menu/context-menu.tsx` (`ContextMenu`, MIT).
 *
 * The menu of a MeiContextMenuTrigger: the actions for whatever was
 * right-clicked. Its corner sits at the pointer, towards the reading
 * direction, and flips or shifts to stay on screen. Arrows, typeahead,
 * submenus (Right and Left, mirrored in RTL), Escape and focus return come
 * from Reka UI; the look and motion are BoardUI's.
 *
 *   <MeiContextMenu aria-label="文件操作" @action="run">
 *     <MeiContextMenuItem id="rename" :icon="RiEditLine">重命名</MeiContextMenuItem>
 *     <MeiContextMenuSubmenu label="移动到">…</MeiContextMenuSubmenu>
 *     <MeiContextMenuSeparator />
 *   </MeiContextMenu>
 */
export interface ContextMenuProps {
  /** Names the menu for screen readers. Default "操作". */
  ariaLabel?: string;
  onAction?: (key: ListKey) => void;
  /** Classes on the panel, e.g. a width. */
  className?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { ContextMenuContent, ContextMenuPortal, injectContextMenuRootContext } from 'reka-ui';
import { cx } from '@/utils/cx';
import { useIslandRoot, useRekaPortal } from '@/aria/island';
import { useOverlayMotion } from '@/aria/motion';
import { useScrollFade } from '@/foundations/scroll-fade/use-scroll-fade';
import MeiScrollFade from '@/foundations/scroll-fade/mei-scroll-fade.vue';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { CONTEXT_MENU_LIST, CONTEXT_MENU_PANEL } from './context-menu-styles';
import { provideContextMenuRootAction } from './context-menu-context';

defineOptions({ name: 'MeiContextMenu', inheritAttrs: false });

const props = withDefaults(defineProps<ContextMenuProps>(), { ariaLabel: '操作' });
const emit = defineEmits<{ action: [key: ListKey] }>();
const attrs = useAttrs();

const root = injectContextMenuRootContext(null);
if (!root) throw new Error('MeiContextMenu must be inside a MeiContextMenuTrigger');

// The panel is its own island: the theme, theme class, variables and font of the island it was opened in
const island = useIslandRoot();
const portal = useRekaPortal();
const fade = useScrollFade();
const motion = useOverlayMotion(root.open, { exitMs: 150 });

provideContextMenuRootAction({
  onAction: (key) => {
    emit('action', key);
  },
  close: () => root.onOpenChange(false),
});

const classes = computed(() =>
  cx(
    'mei-ui mei-island',
    island.class.value,
    CONTEXT_MENU_PANEL,
    motion.holdClass.value,
    (attrs.class as string | undefined) ?? props.className,
  ),
);
// Reka computes the transform origin at the pointer; BoardUI's panel grows from that point
const style = computed(() => ({
  ...island.style.value,
  '--mei-trigger-anchor-point': 'var(--reka-popper-transform-origin)',
  ...motion.holdStyle.value,
}));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <ContextMenuPortal v-bind="portal">
    <ContextMenuContent
      v-bind="{ ...restAttrs, ...island.data.value }"
      :class="classes"
      :style="style"
      :data-entering="motion.entering.value || undefined"
      :data-exiting="motion.exiting.value || undefined"
      data-context-menu
      :aria-label="props.ariaLabel"
      :side-offset="2"
      loop
    >
      <div role="none" class="relative flex min-h-0 flex-col">
        <div role="none" :class="CONTEXT_MENU_LIST" @scroll="fade.onScroll"><slot /></div>
        <MeiScrollFade :progress="fade.progress.value" />
      </div>
    </ContextMenuContent>
  </ContextMenuPortal>
</template>
