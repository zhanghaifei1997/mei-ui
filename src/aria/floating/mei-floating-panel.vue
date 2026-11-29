<script lang="ts">
/**
 * The positioning and motion engine behind Tooltip, Popover and Dropdown —
 * the Vue counterpart of React Aria's `Popover` / `OverlayArrow` pair.
 *
 * It portals a panel out of the island's DOM — to `<body>`, to a container
 * the host named, or in place when the host turned the portal off
 * (`<MeiUIRoot :portal="…">`) — positions it against the trigger the
 * surrounding trigger component registered (offset, flipping, shifting, an
 * optional arrow, a transform origin at the trigger), and plays React Aria's
 * motion contract: `data-entering` on first paint and `data-exiting` while
 * closing, so the upstream class recipes work unchanged. The panel carries
 * `mei-ui` itself because a portal lives outside the island's DOM.
 *
 * Internal: use it through MeiTooltip, MeiPopover and MeiDropdownPopover.
 *
 *   <MeiFloatingPanel :open="open" placement="bottom" :exit-ms="150" class="rounded-2xl border …">
 *     <MeiOverlayArrow v-slot="{ placement }"><svg … /></MeiOverlayArrow>
 *     <slot />
 *   </MeiFloatingPanel>
 */
export interface FloatingPanelProps {
  open: boolean;
  placement?: OverlayPlacement;
  /** Distance from the trigger along the placement axis. Default 8. */
  offset?: number;
  /** Slide along the trigger's edge. */
  crossOffset?: number;
  /** Flip to the opposite side when there is no room. Default true. */
  shouldFlip?: boolean;
  /** Space kept from the viewport edges. Default 12. */
  containerPadding?: number;
  /** How long the exit transition runs, in ms. The panel unmounts after it. */
  exitMs: number;
  id?: string;
  /** Move focus into the panel when it opens (dialogs and menus; not tooltips). */
  autoFocus?: boolean;
  /** Keep the panel mounted (and only hidden) while closed, e.g. to keep state. */
  keepMounted?: boolean;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onUnmounted, provide, ref, shallowRef, toRef, useAttrs, useId, watch, type CSSProperties } from 'vue';
import { FocusScope } from 'reka-ui';
import { useFloatingPanel, type OverlayPlacement } from '@/aria/floating';
import { useFloatingAnchor, useIslandRoot, usePortalTarget } from '@/aria/island';
import { useDirection } from '@/foundations/direction/direction';
import { isTopOverlay, pushOverlay, removeOverlay } from '@/aria/overlay-stack';
import { FloatingPanelKey } from './floating-panel-context';

defineOptions({ name: 'MeiFloatingPanel', inheritAttrs: false });

const props = withDefaults(defineProps<FloatingPanelProps>(), {
  placement: 'bottom',
  offset: 8,
  crossOffset: 0,
  shouldFlip: true,
  containerPadding: 12,
  autoFocus: false,
  keepMounted: false,
});
const emit = defineEmits<{ dismiss: [] }>();
const attrs = useAttrs();

const anchor = useFloatingAnchor();
// The panel is its own island wherever it renders: it carries the theme, theme
// class, variables and font of the island it was opened from
const island = useIslandRoot();
const portal = usePortalTarget();
const direction = useDirection();
const autoId = useId();

const floating = shallowRef<HTMLElement | null>(null);
const arrowElement = shallowRef<HTMLElement | null>(null);
const { placement, isPositioned, floatingStyle, arrowStyle } = useFloatingPanel(anchor, floating, arrowElement, direction, {
  open: toRef(props, 'open'),
  placement: toRef(props, 'placement'),
  offset: toRef(props, 'offset'),
  crossOffset: toRef(props, 'crossOffset'),
  shouldFlip: toRef(props, 'shouldFlip'),
  containerPadding: toRef(props, 'containerPadding'),
});

const mounted = ref(props.open);
const exiting = ref(false);
// `settled` flips off while entering and back on two frames after the first
// position lands, so the entrance transition starts from the right place
const settled = ref(!props.open);
let frame = 0;
let exitTimer: ReturnType<typeof setTimeout> | undefined;

const entering = computed(() => props.open && !settled.value);

watch(
  () => props.open,
  async (open) => {
    clearTimeout(exitTimer);
    cancelAnimationFrame(frame);
    if (open) {
      exiting.value = false;
      mounted.value = true;
      settled.value = false;
      return;
    }
    if (!mounted.value) return;
    if (props.keepMounted) {
      await nextTick();
      exiting.value = false;
      // No exit animation for a kept panel: it simply leaves the flow (the
      // element stays in the DOM, `display: none`, its state intact)
      mounted.value = false;
      return;
    }
    exiting.value = true;
    const element = floating.value;
    await nextTick();
    const unmount = () => {
      exiting.value = false;
      if (!props.open) mounted.value = false;
    };
    if (element) {
      element.addEventListener('transitionend', unmount, { once: true });
      // Fallback for when no transition runs (reduced motion, display changes)
      exitTimer = setTimeout(() => {
        element.removeEventListener('transitionend', unmount);
        unmount();
      }, props.exitMs + 40);
    } else {
      unmount();
    }
  },
  { flush: 'sync' },
);

watch(
  [() => props.open, isPositioned],
  ([open, positioned]) => {
    if (!open || !positioned || settled.value) return;
    let remaining = 2;
    const step = () => {
      remaining -= 1;
      if (remaining > 0) frame = requestAnimationFrame(step);
      else settled.value = true;
    };
    frame = requestAnimationFrame(step);
  },
  { flush: 'post' },
);

// Focus lands on the dialog inside the panel when there is one, else the panel
watch(
  [() => props.open, isPositioned],
  async ([open, positioned]) => {
    if (!open || !positioned || !props.autoFocus) return;
    await nextTick();
    const element = floating.value;
    if (!element || document.activeElement === element) return;
    const alreadyInside = element.contains(document.activeElement);
    if (!alreadyInside) ((element.querySelector('[role="dialog"]') ?? element) as HTMLElement).focus({ preventScroll: true });
  },
  { flush: 'post' },
);

// A modal or a drawer open on the page hides everything outside itself for assistive technology —
// this island included, since it lives in `body` rather than in the dialog's DOM (a kept-mounted
// panel was already there to be hidden). Open, the panel is part of the dialog's business, so the
// hiding is lifted; the dialog's own undo stays sound, it only takes the attribute off again.
watch(
  [() => props.open, isPositioned],
  async ([open, positioned]) => {
    if (!open || !positioned) return;
    await nextTick();
    const element = floating.value;
    if (element?.getAttribute('aria-hidden') === 'true') element.removeAttribute('aria-hidden');
  },
  { flush: 'post' },
);

// Escape closes the topmost overlay only
let token: symbol | null = null;
watch(
  () => props.open,
  (open) => {
    if (open) token = pushOverlay();
    else if (token) {
      removeOverlay(token);
      token = null;
    }
  },
  { immediate: true, flush: 'sync' },
);
const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape' || !props.open) return;
  if (token && !isTopOverlay(token)) return;
  event.stopPropagation();
  emit('dismiss');
};
onUnmounted(() => {
  if (token) removeOverlay(token);
  clearTimeout(exitTimer);
  cancelAnimationFrame(frame);
});

provide(FloatingPanelKey, { placement, arrowStyle, arrowElement, floating });

const panelStyle = computed<CSSProperties>(() => ({
  ...island.style.value,
  ...floatingStyle.value,
  // A kept-mounted panel leaves the flow and the accessibility tree while closed
  display: !mounted.value ? 'none' : undefined,
}));

// Everything except `class` (merged separately) falls through to the panel
// element itself: `role`, `aria-*`, `data-*`
const panelAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, ...island.data.value };
});

defineExpose({ floating, placement, isPositioned });
</script>

<template>
  <!-- The island's `portal` decides where: `<body>` by default, a container the host named, or in place (`portal={false}`). -->
  <Teleport :to="portal.to" :disabled="portal.disabled" :defer="portal.defer">
    <!-- A focus scope of the panel's own, present while the panel takes focus. A portal is outside
         the DOM of the dialog it was opened in, so the dialog's trapped scope would otherwise pull
         focus straight back — keyboard input never reaching the panel's items. Entering Reka's
         scope stack pauses that trap for exactly as long as the panel is open; both of the scope's
         own focus moves are declined, because where focus goes is decided below (`autoFocus`). -->
    <FocusScope
      v-if="mounted || keepMounted"
      as-child
      :trapped="false"
      :present="props.autoFocus"
      @mount-auto-focus="(event) => event.preventDefault()"
      @unmount-auto-focus="(event) => event.preventDefault()"
    >
      <div
        ref="floating"
        v-bind="panelAttrs"
        :id="props.id ?? autoId"
        class="mei-ui mei-island"
        :class="[island.class.value, attrs.class]"
        :dir="direction"
        :data-placement="placement"
        :data-entering="entering || undefined"
        :data-exiting="exiting || undefined"
        :style="panelStyle"
        tabindex="-1"
        @keydown="onKeydown"
      >
        <slot :placement="placement" :exiting="exiting" />
      </div>
    </FocusScope>
  </Teleport>
</template>
