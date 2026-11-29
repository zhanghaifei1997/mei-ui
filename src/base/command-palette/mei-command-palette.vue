<script lang="ts">
/**
 * Ported from BoardUI `components/base/command-palette/command-palette.tsx` (MIT).
 *
 * Command palette — a searchable list of actions and destinations, opened
 * with ⌘K / Ctrl+K: jump to a page, run a command, find a record.
 *
 *   <MeiCommandPalette v-model:open="open" @action="run">
 *     <MeiCommandPaletteSection title="导航">
 *       <MeiCommandPaletteItem id="home" :icon="RiHome5Line">首页</MeiCommandPaletteItem>
 *     </MeiCommandPaletteSection>
 *   </MeiCommandPalette>
 *
 * A black/20 scrim and a compact radius/2xl panel 12vh from the top that fades
 * in, lifts 10px and sharpens from a 4px blur over 200ms; a 40px search row
 * over 32px rows in a scrolling list with the shared progressive top blur;
 * and a footer of key hints.
 *
 * The input keeps focus while the arrows move one highlight through the list
 * (it glides between rows), Enter runs the highlighted command, Escape clears
 * the query and then closes, and focus returns to wherever it was. Items
 * filter by their text with a match that ignores case and accents; pass
 * `:filter="null"` and filter the rows yourself for custom ranking.
 *
 * Micro-motion while searching, in CSS: the list eases to its new height as
 * results come and go, rows that appear fade and rise 4px in.
 */
export interface CommandPaletteProps {
  isOpen?: boolean;
  /** Controlled open state (`v-model:open`). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  /** Letter that opens and closes it with ⌘ / Ctrl. `false` turns the shortcut off. Default "k". */
  shortcut?: string | false;
  /** Accessible name of the dialog. Default "命令面板". */
  ariaLabel?: string;
  placeholder?: string;
  /** Controlled query (`v-model:input-value`). */
  inputValue?: string;
  onInputChange?: (value: string) => void;
  /** Match rows against the query; `null` shows the rows as given. */
  filter?: ((textValue: string, inputValue: string) => boolean) | null;
  /** Called with the id of the row run from the keyboard or the pointer, after the palette closes. */
  onAction?: (key: ListKey) => void;
  /** Shown when nothing matches. Default "没有匹配的结果". */
  emptyState?: string;
  /** `false` hides the hint row under the list. */
  footer?: boolean;
  /**
   * `false` opens it without making the rest of the page inert: nothing
   * outside is hidden from screen readers or blocked to the pointer, and no
   * focus is trapped. For a palette that lives inside a window of the host's.
   */
  modal?: boolean;
  /** Classes on the panel. */
  className?: string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, shallowRef, useAttrs, watch } from 'vue';
import { DialogContent, DialogPortal, DialogRoot, DialogTitle, VisuallyHidden } from 'reka-ui';
import { useOverlayTriggerState, type OverlayTriggerState } from '@/aria/overlay-state';
import { useControllable } from '@/aria/controllable';
import { useOverlayMotion } from '@/aria/motion';
import { useContainerOverlay, useIslandRoot, useRekaPortal } from '@/aria/island';
import { useDirection } from '@/foundations/direction/direction';
import { useVisualViewportHeight } from '@/aria/use-visual-viewport';
import { useScrollFade } from '@/foundations/scroll-fade/use-scroll-fade';
import MeiScrollFade from '@/foundations/scroll-fade/mei-scroll-fade.vue';
import MeiKbd from '@/base/badges/mei-kbd.vue';
import MeiDialogOverlay from '@/base/modal/mei-dialog-overlay.vue';
import { cx } from '@/utils/cx';
import { contains } from '@/aria/listbox/list-navigation';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { RiArrowDownLine, RiArrowUpLine, RiCloseCircleFill, RiCornerDownLeftLine, RiSearchLine } from '@/icons/generated/index';
import { COMMAND_PALETTE_DEFAULTS, provideCommandPalette } from './command-palette-context';

defineOptions({ name: 'MeiCommandPalette', inheritAttrs: false });

const props = withDefaults(defineProps<CommandPaletteProps>(), { ...COMMAND_PALETTE_DEFAULTS, footer: true, filter: undefined });
const emit = defineEmits<{
  'update:isOpen': [value: boolean];
  'update:open': [value: boolean];
  'update:inputValue': [value: string];
  'update:input-value': [value: string];
  action: [key: ListKey];
}>();
const slots = defineSlots<{ default?: () => unknown; footer?: () => unknown }>();
const attrs = useAttrs();
// The palette is portalled, so it is its own island: theme, theme class, variables and font travel with it
const island = useIslandRoot();
const portal = useRekaPortal();
const inContainer = useContainerOverlay();
const direction = useDirection();

const openState: OverlayTriggerState = useOverlayTriggerState({
  get isOpen() {
    // `open` is the `v-model` name, `isOpen` React Aria's; either controls the palette
    return props.isOpen ?? props.open;
  },
  get defaultOpen() {
    return props.defaultOpen;
  },
  onOpenChange: (value) => {
    props.onOpenChange?.(value);
    emit('update:isOpen', value);
    emit('update:open', value);
    if (value) {
      // Every opening starts fresh: an empty query and the list at its top
      inputValue.value = '';
      fade.reset();
    }
  },
});

const inputValue = useControllable<string>(
  () => props.inputValue,
  () => '',
  (value) => {
    props.onInputChange?.(value);
    emit('update:inputValue', value);
    emit('update:input-value', value);
  },
);

/** The filter decides which rows are shown; `null` shows the rows as given. */
const matches = (textValue: string) => {
  const query = inputValue.value;
  if (!query || props.filter === null) return true;
  return props.filter ? props.filter(textValue, query) : contains(textValue, query);
};

const context = provideCommandPalette({
  inputValue,
  isOpen: openState.isOpen,
  matches,
  close: () => openState.close(),
  onAction: (key) => {
    emit('action', key);
  },
});

// The letter that opens and closes it
onMounted(() => {
  const onKeyDown = (event: KeyboardEvent) => {
    if (props.shortcut === false) return;
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== String(props.shortcut).toLowerCase()) return;
    event.preventDefault();
    openState.isOpen.value = !openState.isOpen.value;
  };
  window.addEventListener('keydown', onKeyDown);
  onUnmounted(() => window.removeEventListener('keydown', onKeyDown));
});

/* The list frame eases between heights; the highlight is one element that
   glides between rows. Both are written straight to the DOM, so a keystroke
   or a scroll never re-renders the rows to move them. */
const frameRef = shallowRef<HTMLElement | null>(null);
const listRef = shallowRef<HTMLElement | null>(null);
const trackRef = shallowRef<HTMLElement | null>(null);
const glowRef = shallowRef<HTMLElement | null>(null);
const inputRef = shallowRef<HTMLElement | null>(null);
const fade = useScrollFade();
let shown = false;

const activeRow = () => context.list.options.value.find((option) => option.key === context.list.activeKey.value)?.el ?? null;

/** Move the highlight onto the highlighted row: landing on it when it first appears, gliding afterwards. */
const place = () => {
  const glow = glowRef.value;
  const row = activeRow();
  if (!glow) return;
  if (!row || !row.isConnected) {
    glow.style.opacity = '0';
    shown = false;
    return;
  }
  const geometry = `translate(${row.offsetLeft}px, ${row.offsetTop}px)`;
  if (!shown) {
    // Appearing: land on the row, then fade in, rather than sliding in from the last spot
    glow.style.transition = 'none';
    glow.style.transform = geometry;
    glow.style.width = `${row.offsetWidth}px`;
    glow.style.height = `${row.offsetHeight}px`;
    void glow.offsetHeight;
    glow.style.transition = '';
  }
  glow.style.transform = geometry;
  glow.style.width = `${row.offsetWidth}px`;
  glow.style.height = `${row.offsetHeight}px`;
  glow.style.opacity = '1';
  shown = true;
};

/** Measure the list at its natural height (capped by the frame's max-height), then ease from the old height to it. */
const resize = (animate: boolean) => {
  const frame = frameRef.value;
  if (!frame) return;
  const from = frame.style.height;
  frame.style.height = 'auto';
  const to = `${frame.offsetHeight}px`;
  if (!animate || !from || from === to) {
    frame.style.height = to;
    return;
  }
  frame.style.height = from;
  void frame.offsetHeight;
  frame.style.height = to;
};

const onListScroll = (event: Event) => {
  fade.onScroll(event);
  if (trackRef.value) trackRef.value.style.transform = `translateY(${-(event.currentTarget as HTMLElement).scrollTop}px)`;
};

// Filtering can update the rows a commit after the query does, so follow the DOM
let stopObservers: (() => void) | null = null;
watch(
  openState.isOpen,
  async (open) => {
    stopObservers?.();
    stopObservers = null;
    if (!open) return;
    await nextTick();
    const list = listRef.value;
    if (!list) return;
    shown = false;
    resize(false);
    place();
    // The list is filled a frame or two after the panel mounts. Until the panel's
    // 200ms entrance is over the list takes its height at once, so the first open
    // never grows from the empty state.
    let settled = false;
    const settle = window.setTimeout(() => {
      settled = true;
    }, 240);
    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        resize(settled);
        place();
      });
    });
    observer.observe(list, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    const ro = new ResizeObserver(() => {
      resize(settled);
      place();
    });
    ro.observe(list);
    stopObservers = () => {
      observer.disconnect();
      ro.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
    };
    context.list.settle();
    inputRef.value?.focus({ preventScroll: true });
  },
  { flush: 'post' },
);

// The highlight follows the arrows and the pointer
watch(context.list.activeKey, () => {
  place();
  context.list.scrollActiveIntoView();
});
watch(inputValue, async () => {
  await nextTick();
  await context.list.settle();
  resize(true);
  place();
});

const isEmpty = computed(() => context.list.options.value.length === 0 || context.list.enabled.value.length === 0);
const hasQuery = computed(() => inputValue.value.length > 0);

/* Keyboard: the input keeps focus; the highlight moves through the list. */
const onInputKeydown = (event: KeyboardEvent) => {
  const list = context.list;
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      list.navigate('next');
      break;
    case 'ArrowUp':
      event.preventDefault();
      list.navigate('prev');
      break;
    case 'Home':
    case 'End':
      event.preventDefault();
      list.navigate(event.key === 'Home' ? 'first' : 'last');
      break;
    case 'Enter':
      if (list.activeKey.value === null) return;
      event.preventDefault();
      context.run(list.activeKey.value);
      break;
    case 'Escape':
      // Escape clears the query first, and closes on the next press
      if (inputValue.value) {
        event.preventDefault();
        event.stopPropagation();
        inputValue.value = '';
      }
      break;
    default:
  }
};

// Motion: Reka's overlay stays mounted until its animation ends, so while closing
// both elements carry the invisible hold animation of `useOverlayMotion`
const overlayMotion = useOverlayMotion(openState.isOpen, { exitMs: 200 });
const panelMotion = useOverlayMotion(openState.isOpen, { exitMs: 200 });
const viewportStyle = useVisualViewportHeight();

// Under <body> the overlay covers the viewport; inside a container of the host's it fills that container instead
const overlayClasses = computed(() =>
  cx(
    'mei-ui mei-island group/palette z-(--z-index-overlay) flex items-start justify-center px-4 pt-[12vh]',
    'fixed inset-x-0 top-0 h-(--visual-viewport-height)',
    inContainer.value && 'absolute inset-0 h-full',
    overlayMotion.holdClass.value,
  ),
);
const overlayStyle = computed(() => ({ ...island.style.value, ...viewportStyle.value, ...overlayMotion.holdStyle.value }));
const backdropClasses =
  'absolute inset-0 bg-black/20 transition-opacity duration-150 ease-out group-data-[entering]/palette:opacity-0 group-data-[exiting]/palette:opacity-0';
const panelClasses = computed(() =>
  cx(
    'relative flex max-h-[min(520px,76vh)] w-full max-w-[520px] flex-col outline-none',
    'transition-[opacity,translate,scale,filter] duration-200 ease-out',
    'data-[entering]:opacity-0 data-[exiting]:opacity-0',
    'motion-safe:data-[entering]:translate-y-2.5 motion-safe:data-[entering]:scale-[0.98] motion-safe:data-[entering]:blur-[4px]',
    'motion-safe:data-[exiting]:translate-y-2 motion-safe:data-[exiting]:scale-[0.98] motion-safe:data-[exiting]:blur-[3px]',
    panelMotion.holdClass.value,
    props.className,
  ),
);
const panelStyle = computed(() => panelMotion.holdStyle.value);
const dialogClasses = computed(() =>
  cx(
    'flex min-h-0 flex-1 flex-col overflow-clip rounded-2xl border border-border-button-default bg-background-primary-default shadow-sidebar outline-none',
    // Every Kbd inside the panel takes the lighter subtle chip: it sits on white
    // and the hover grey rather than on a grey search pill
    '[--color-kbd-background:var(--color-kbd-subtle-background)]',
    attrs.class as string | undefined,
  ),
);
const searchClasses =
  'group/search flex h-10 shrink-0 items-center gap-2.5 border-b border-separator-border ps-3.5 pe-2.5';
const searchIconClasses =
  'size-4 shrink-0 text-foreground-icon-secondary transition-colors duration-150 group-data-[empty]/search:text-foreground-icon-tertiary';
const inputClasses =
  'min-w-0 flex-1 bg-transparent text-body-medium text-text-primary outline-none placeholder:text-text-tertiary [&::-webkit-search-cancel-button]:hidden';
const clearClasses = computed(() =>
  cx(
    'flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-icon-tertiary outline-none',
    'transition-[opacity,scale,color] duration-150 ease-out hover:text-foreground-icon-secondary',
    'focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    !hasQuery.value && 'pointer-events-none opacity-0 motion-safe:scale-50',
  ),
);
const frameClasses =
  'relative flex min-h-0 flex-col transition-[height] duration-200 ease-out motion-reduce:transition-none';
const trackClasses = 'absolute inset-x-0 top-0';
const glowClasses =
  'absolute top-0 left-0 rounded-2lg bg-dropdown-item-hover-background opacity-0 transition-[transform,height,width,opacity] duration-150 ease-out motion-reduce:transition-none';
const listClasses =
  'relative flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain p-1.5 outline-none [scrollbar-width:thin]';
const emptyClasses =
  'flex min-h-28 flex-col items-center justify-center gap-1 px-4 text-center text-body-medium text-text-tertiary transition-[opacity,translate] duration-200 ease-out starting:translate-y-1 starting:opacity-0';
const footerClasses =
  'flex h-9 shrink-0 items-center justify-between gap-3 border-t border-separator-border px-3.5 text-body-2-regular text-text-tertiary';
const hintClasses = 'flex items-center gap-1.5';
</script>

<template>
  <DialogRoot :open="openState.isOpen.value" :modal="props.modal" @update:open="(value: boolean) => (openState.isOpen.value = value)">
    <DialogPortal v-bind="portal">
      <MeiDialogOverlay
        v-bind="island.data.value"
        :class="overlayClasses"
        :style="overlayStyle"
        :dir="direction"
        :data-entering="overlayMotion.entering.value || undefined"
        :data-exiting="overlayMotion.exiting.value || undefined"
      >
        <div aria-hidden="true" :class="backdropClasses" />
        <DialogContent
          :class="panelClasses"
          :style="panelStyle"
          :data-entering="panelMotion.entering.value || undefined"
          :data-exiting="panelMotion.exiting.value || undefined"
          :aria-describedby="null"
        >
          <!-- The palette is named by its search row's label; Reka's dialog still needs a title element. -->
          <VisuallyHidden data-dialog-title-fallback>
            <DialogTitle>{{ props.ariaLabel }}</DialogTitle>
          </VisuallyHidden>
          <div role="dialog" :aria-label="props.ariaLabel" :class="dialogClasses" tabindex="-1">
            <div :class="searchClasses" :data-empty="!hasQuery || undefined" role="none">
              <RiSearchLine :class="searchIconClasses" aria-hidden="true" />
              <input
                ref="inputRef"
                type="search"
                :value="inputValue"
                :placeholder="props.placeholder"
                :aria-label="props.ariaLabel"
                :class="inputClasses"
                role="combobox"
                aria-expanded="true"
                aria-autocomplete="list"
                :aria-controls="context.listId"
                :aria-activedescendant="context.list.activeId.value"
                @input="(event: Event) => (inputValue = (event.target as HTMLInputElement).value)"
                @keydown="onInputKeydown"
              />
              <button type="button" aria-label="清空搜索" :class="clearClasses" @click="inputValue = ''">
                <RiCloseCircleFill class="size-4" aria-hidden="true" />
              </button>
            </div>

            <div ref="frameRef" :class="frameClasses" role="none">
              <!-- The highlight rides a track that follows the list's scroll, behind the transparent list. -->
              <div aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden" role="none">
                <div ref="trackRef" :class="trackClasses" role="none"><div ref="glowRef" :class="glowClasses" /></div>
              </div>
              <div
                ref="listRef"
                role="menu"
                :id="context.listId"
                :aria-label="props.ariaLabel"
                :class="listClasses"
                @scroll="onListScroll"
              >
                <slot />
                <div v-if="isEmpty" :class="emptyClasses">{{ props.emptyState }}</div>
              </div>
              <MeiScrollFade :progress="fade.progress.value" />
            </div>

            <div v-if="props.footer !== false" :class="footerClasses">
              <slot name="footer">
                <span :class="hintClasses">
                  <MeiKbd aria-label="上方向键"><RiArrowUpLine class="size-3" aria-hidden="true" /></MeiKbd>
                  <MeiKbd aria-label="下方向键"><RiArrowDownLine class="size-3" aria-hidden="true" /></MeiKbd>
                  移动
                </span>
                <span :class="hintClasses">
                  <MeiKbd aria-label="回车键"><RiCornerDownLeftLine class="size-3" aria-hidden="true" /></MeiKbd>
                  选择
                </span>
              </slot>
            </div>
          </div>
        </DialogContent>
      </MeiDialogOverlay>
    </DialogPortal>
  </DialogRoot>
</template>
