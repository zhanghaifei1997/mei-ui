<script lang="ts">
/**
 * The shared shell of MeiModal and MeiDrawer: Reka's dialog portal, overlay and
 * content, dressed with React Aria's overlay motion contract so BoardUI's class
 * recipes work unchanged:
 *
 *   - the overlay carries `data-entering` / `data-exiting`, which its backdrop
 *     reads through the named group (`group-data-[entering]/modal`);
 *   - `motion="modal"`: the panel condenses in — a `visible` flag flips on two
 *     frames after mount, and back off as soon as closing starts;
 *   - `motion="drawer"`: the panel itself carries `data-entering` /
 *     `data-exiting` for its slide-in classes.
 *
 * Reka keeps an overlay mounted until a CSS animation on it ends, so while
 * closing both elements carry the invisible hold animation of
 * `useOverlayMotion` for exactly as long as the transition runs.
 *
 * A modal dialog's container is Reka's overlay; a non-modal one's
 * (`modal="false"`) is the same element as a plain `div`, because Reka's
 * overlay exists only for modal dialogs — `MeiDialogOverlay` picks one.
 *
 * Where the overlay renders follows the island's `portal` (`<MeiUIRoot
 * :portal="…">`): under `<body>` it covers the viewport; inside a container
 * of the host's (a named target, or in place) it covers that container instead,
 * and nothing else on the page is covered.
 *
 * Internal: use MeiModal / MeiDrawer.
 */
export interface DialogSurfaceProps {
  /** Classes on the full-screen overlay (the flex container), including its `group/<name>`. */
  overlayClassName: string;
  /** Classes on the dimmed layer behind the panel. */
  backdropClassName: string;
  /** Classes on the panel: the element that animates. */
  panelClassName: string;
  /** Classes on the dialog surface inside the panel. */
  dialogClassName: string;
  motion?: 'modal' | 'drawer';
  role?: 'dialog' | 'alertdialog';
  /** Accessible name when the content has no MeiModalHeader title. */
  ariaLabel?: string;
  /** Close on a backdrop press. Default true. */
  isDismissable?: boolean;
  /** Ignore Escape. */
  isKeyboardDismissDisabled?: boolean;
  /** Transition length in ms. Default 300. */
  exitMs?: number;
}
</script>

<script setup lang="ts">
import { computed, inject, provide, ref, type CSSProperties } from 'vue';
import { DialogContent, DialogPortal, DialogTitle, injectDialogRootContext, VisuallyHidden } from 'reka-ui';
import { cx } from '@/utils/cx';
import { useContainerOverlay, useIslandRoot, useRekaPortal } from '@/aria/island';
import { useDirection } from '@/foundations/direction/direction';
import { useOverlayMotion } from '@/aria/motion';
import { useVisualViewportHeight } from '@/aria/use-visual-viewport';
import MeiDialogOverlay from './mei-dialog-overlay.vue';
import { DialogDescriptionKey, DialogTitleKey } from './modal-context';

defineOptions({ name: 'MeiDialogSurface' });

const props = withDefaults(defineProps<DialogSurfaceProps>(), {
  motion: 'modal',
  role: 'dialog',
  isDismissable: true,
  isKeyboardDismissDisabled: false,
  exitMs: 300,
});

const root = injectDialogRootContext(null);
if (!root) throw new Error('MeiDialogSurface must be inside a DialogRoot (use MeiModal / MeiDrawer)');

const island = useIslandRoot();
const portal = useRekaPortal();
const inContainer = useContainerOverlay();
const direction = useDirection();
const viewportStyle = useVisualViewportHeight();

// The open state drives both elements' motion. `visible` is React Aria's:
// false while entering (the panel condenses in) and while exiting.
const open = computed(() => root.open.value);
const overlayMotion = useOverlayMotion(open, { exitMs: props.exitMs });
const panelMotion = useOverlayMotion(open, { exitMs: props.exitMs });
const visible = computed(() => open.value && !panelMotion.entering.value);

// The dialog is described by its header description when it has one; without
// one the attribute comes off entirely (Reka points it at an id that does not
// exist, and warns about it).
const descriptionId = ref<string | undefined>(undefined);
provide(DialogDescriptionKey, {
  register: (id) => {
    descriptionId.value = id;
  },
  unregister: (id) => {
    if (descriptionId.value === id) descriptionId.value = undefined;
  },
});

// A MeiModalHeader brings the dialog's title element. Without one the dialog
// is named by `aria-label`, which Reka still needs a title element for: a
// hidden title carries it.
const hasTitle = ref(false);
provide(DialogTitleKey, {
  register: () => {
    hasTitle.value = true;
  },
  unregister: () => {
    hasTitle.value = false;
  },
});

const overlayStyle = computed<CSSProperties>(
  () => ({ ...island.style.value, ...viewportStyle.value, ...overlayMotion.holdStyle.value }) as CSSProperties,
);

const MODAL_MOTION = 'transform-gpu transition-[opacity,transform,filter] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] will-change-[opacity,transform,filter]';

const panelClasses = computed(() =>
  cx(
    'relative flex w-full flex-col outline-none',
    props.motion === 'modal' && MODAL_MOTION,
    props.motion === 'modal' && (visible.value ? 'scale-100 opacity-100 blur-0' : 'scale-[0.85] opacity-0 blur-[4px]'),
    props.panelClassName,
    panelMotion.holdClass.value,
  ),
);
const dialogClasses = computed(() => cx(props.dialogClassName));

// The overlay's geometry lives here, not in each caller: under <body> it
// covers the viewport (`fixed inset-x-0 top-0 h-(--visual-viewport-height)`);
// inside a container of the host's it fills that container instead (`absolute
// inset-0 h-full`). A caller's `overlayClassName` can still shape it, and
// these come last so the container form wins the merge.
const overlayClasses = computed(() =>
  cx(
    island.class.value,
    'fixed inset-x-0 top-0 h-(--visual-viewport-height)',
    props.overlayClassName,
    inContainer.value && 'absolute inset-0 h-full',
    overlayMotion.holdClass.value,
  ),
);

/**
 * A MeiUI floating panel opened from inside the dialog — a dropdown, a
 * popover, a select's list — may be portalled out of the dialog's DOM, so
 * Reka would read a press or a focus move into it as "outside" and dismiss
 * the dialog. Such a panel carries `data-placement`.
 */
const insideFloatingPanel = (event: Event) => event.target instanceof Element && event.target.closest('.mei-ui[data-placement]') !== null;

// What the overlay container and the content take in both branches of the template below
const overlayBindings = computed(() => ({
  ...island.data.value,
  class: overlayClasses.value,
  dir: direction,
  'data-entering': overlayMotion.entering.value || undefined,
  'data-exiting': overlayMotion.exiting.value || undefined,
}));

const contentBindings = computed(() => ({
  class: panelClasses.value,
  role: props.role,
  'aria-label': props.ariaLabel,
  'aria-describedby': descriptionId.value ?? null,
  'data-entering': panelMotion.entering.value || undefined,
  'data-exiting': panelMotion.exiting.value || undefined,
  onPointerDownOutside: (event: Event) => (insideFloatingPanel(event) || !props.isDismissable) && event.preventDefault(),
  // A press outside that was prevented leaves Reka's non-modal content unaware of it, so the focus that
  // press gives to something else must be prevented too — or it would close the dialog as a focus move
  onFocusOutside: (event: Event) => (insideFloatingPanel(event) || !props.isDismissable) && event.preventDefault(),
  onEscapeKeyDown: (event: Event) => props.isKeyboardDismissDisabled && event.preventDefault(),
}));

/**
 * Reka's overlay exists only for a modal dialog; `MeiDialogOverlay` is the
 * container either way.
 */
</script>

<template>
  <DialogPortal v-bind="portal">
    <MeiDialogOverlay v-bind="overlayBindings" :style="overlayStyle">
      <div aria-hidden="true" :class="backdropClassName" />
      <DialogContent v-bind="contentBindings">
        <VisuallyHidden v-if="!hasTitle" data-dialog-title-fallback>
          <DialogTitle>{{ props.ariaLabel }}</DialogTitle>
        </VisuallyHidden>
        <div :class="dialogClasses">
          <slot />
        </div>
      </DialogContent>
    </MeiDialogOverlay>
  </DialogPortal>
</template>
