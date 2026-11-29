import {
  arrow,
  autoUpdate,
  computePosition,
  flip,
  hide,
  limitShift,
  offset,
  shift,
  size,
  type Middleware,
  type Placement,
} from '@floating-ui/dom';
import { computed, nextTick, onUnmounted, ref, watch, type CSSProperties, type Ref } from 'vue';

/**
 * React Aria's placement vocabulary: a side, optionally pinned to its start or
 * end (`bottom start`), or — for panels that hang off a vertical edge — a side
 * followed by a physical corner (`right top`, `left bottom`).
 */
export type OverlayPlacement =
  | 'bottom'
  | 'bottom start'
  | 'bottom end'
  | 'bottom left'
  | 'bottom right'
  | 'top'
  | 'top start'
  | 'top end'
  | 'top left'
  | 'top right'
  | 'left'
  | 'left start'
  | 'left end'
  | 'left top'
  | 'left bottom'
  | 'right'
  | 'right start'
  | 'right end'
  | 'right top'
  | 'right bottom';

export type OverlaySide = 'top' | 'bottom' | 'left' | 'right';

export interface FloatingPanelOptions {
  open: Ref<boolean>;
  placement: Ref<OverlayPlacement>;
  /** Distance from the trigger, along the placement axis. */
  offset: Ref<number | undefined>;
  /** Slide along the trigger's edge. */
  crossOffset: Ref<number | undefined>;
  /** Flip to the opposite side when there is no room. Default true. */
  shouldFlip: Ref<boolean | undefined>;
  /** Space kept from the viewport (and scroll-container) edges. Default 12. */
  containerPadding: Ref<number | undefined>;
  /** Minimum distance between the arrow tip and the floating element's corner. */
  arrowPadding?: Ref<number | undefined>;
}

const DEFAULT_OFFSET = 8;
const DEFAULT_PADDING = 12;

/** `bottom start` → `bottom-start` (start/end are resolved for RTL by floating-ui); the physical corners `right top` → `right-start`. */
export function toFloatingPlacement(placement: OverlayPlacement): Placement {
  const [side, align] = placement.split(' ') as [OverlaySide, string | undefined];
  if (align === 'left' || align === 'top') return `${side}-start` as Placement;
  if (align === 'right' || align === 'bottom') return `${side}-end` as Placement;
  return placement.replace(' ', '-') as Placement;
}

export function sideOf(placement: OverlayPlacement): OverlaySide {
  return placement.split(' ')[0] as OverlaySide;
}

const roundByDPR = (value: number) => {
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  return Math.round(value * dpr) / dpr;
};

/**
 * Positions an overlay against its trigger the way React Aria's
 * `useOverlayPosition` does: offset, viewport flipping, shifting to stay in
 * view, an available-size read-out, an optional arrow and a transform origin
 * at the point nearest the trigger.
 *
 * The overlay element must be a direct child of the portal container (body).
 * Bind the returned values on it:
 *
 *   <div ref="floating" :style="floatingStyle" :data-placement="placement">
 *     <div :style="arrowStyle"><svg … /></div>
 *   </div>
 */
export function useFloatingPanel(
  reference: Ref<HTMLElement | null>,
  floating: Ref<HTMLElement | null>,
  arrowElement: Ref<HTMLElement | SVGSVGElement | null>,
  direction: Ref<'ltr' | 'rtl'>,
  options: FloatingPanelOptions,
) {
  const placement = ref<OverlayPlacement>(options.placement.value);
  const arrowX = ref<number | undefined>(undefined);
  const arrowY = ref<number | undefined>(undefined);
  const arrowCenterOffset = ref(0);
  const isPositioned = ref(false);
  const referenceHidden = ref(false);
  const anchorPoint = ref('50% 0%');

  let stopAutoUpdate: (() => void) | undefined;

  const update = async () => {
    const referenceEl = reference.value;
    const floatingEl = floating.value;
    if (!referenceEl || !floatingEl) return;
    const padding = options.containerPadding.value ?? DEFAULT_PADDING;
    const arrowEl = arrowElement.value;
    const middleware: Middleware[] = [
      offset({ mainAxis: options.offset.value ?? DEFAULT_OFFSET, crossAxis: options.crossOffset.value ?? 0 }),
    ];
    if (options.shouldFlip.value !== false) middleware.push(flip({ padding }));
    middleware.push(
      shift({ padding, limiter: limitShift() }),
      size({
        padding,
        apply: ({ availableWidth, availableHeight, elements }) => {
          elements.floating.style.setProperty('--mei-available-width', `${Math.floor(availableWidth)}px`);
          elements.floating.style.setProperty('--mei-available-height', `${Math.floor(availableHeight)}px`);
        },
      }),
    );
    if (arrowEl) middleware.push(arrow({ element: arrowEl as HTMLElement, padding: options.arrowPadding?.value ?? 0 }));
    middleware.push(hide({ strategy: 'referenceHidden' }));

    const result = await computePosition(referenceEl, floatingEl, {
      placement: toFloatingPlacement(options.placement.value),
      middleware,
      strategy: 'absolute',
    });

    Object.assign(floatingEl.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      transform: `translate(${roundByDPR(result.x)}px, ${roundByDPR(result.y)}px)`,
    });
    // React Aria exposes the trigger's size to the overlay as CSS variables;
    // Select's "at least as wide as the trigger" panel reads this one.
    floatingEl.style.setProperty('--mei-trigger-width', `${Math.round(referenceEl.getBoundingClientRect().width)}px`);
    placement.value = result.placement.replace('-', ' ') as OverlayPlacement;
    arrowX.value = result.middlewareData.arrow?.x;
    arrowY.value = result.middlewareData.arrow?.y;
    arrowCenterOffset.value = result.middlewareData.arrow?.centerOffset ?? 0;
    referenceHidden.value = Boolean(result.middlewareData.hide?.referenceHidden);
    isPositioned.value = true;

    // Transform origin at the point nearest the trigger: the arrow tip when
    // there is one, otherwise the middle of the edge that faces the trigger.
    const side = sideOf(placement.value);
    const align = placement.value.split(' ')[1];
    const alignX = align ? (align === 'start') === (direction.value === 'ltr') ? '0%' : '100%' : '50%';
    const alignY = align === 'start' ? '0%' : align === 'end' ? '100%' : '50%';
    const arrowRect = arrowEl?.getBoundingClientRect();
    const arrowWidth = arrowRect?.width ?? 0;
    const arrowHeight = arrowRect?.height ?? 0;
    const cannotCenterArrow = arrowCenterOffset.value !== 0;
    let x = alignX;
    let y = alignY;
    if (arrowEl && !cannotCenterArrow) {
      const cx = `${(arrowX.value ?? 0) + arrowWidth / 2}px`;
      const cy = `${(arrowY.value ?? 0) + arrowHeight / 2}px`;
      if (side === 'bottom' || side === 'top') x = cx;
      else y = cy;
    }
    if (side === 'bottom') y = `${-arrowHeight}px`;
    else if (side === 'top') y = `${floatingEl.offsetHeight + arrowHeight}px`;
    else if (side === 'right') x = `${-arrowHeight}px`;
    else if (side === 'left') x = `${floatingEl.offsetWidth + arrowHeight}px`;
    anchorPoint.value = `${x} ${y}`;
  };

  watch(
    [floating, reference, direction, options.placement, options.offset, options.crossOffset, options.shouldFlip, options.containerPadding],
    () => {
      update();
    },
    { flush: 'post' },
  );

  // Keep up with scroll and resize while the overlay is mounted
  watch(
    floating,
    (el, _previous, onCleanup) => {
      if (!el) return;
      stopAutoUpdate?.();
      stopAutoUpdate = autoUpdate(reference.value!, el, update, { animationFrame: false });
      onCleanup(() => {
        stopAutoUpdate?.();
        stopAutoUpdate = undefined;
      });
    },
    { flush: 'post' },
  );

  watch(
    options.open,
    async (open) => {
      if (!open) {
        stopAutoUpdate?.();
        stopAutoUpdate = undefined;
        isPositioned.value = false;
        return;
      }
      // A panel kept mounted while closed (MeiFloatingPanel `keepMounted`) is
      // the same element on the way back in, so none of the watchers above
      // fire for it: position it and resume scroll/resize tracking here, or
      // it would stay hidden and unpositioned for good.
      const el = floating.value;
      const referenceEl = reference.value;
      if (!el || !referenceEl) return;
      // The panel drops `display: none` in this same tick; measure after it
      await nextTick();
      if (!options.open.value || floating.value !== el) return;
      stopAutoUpdate?.();
      stopAutoUpdate = autoUpdate(referenceEl, el, update, { animationFrame: false });
      update();
    },
    { flush: 'sync' },
  );

  onUnmounted(() => stopAutoUpdate?.());

  const floatingStyle = computed(() => ({
    // Hidden until the first position lands, so it never flashes in the corner
    visibility: (!isPositioned.value || referenceHidden.value ? 'hidden' : undefined) as CSSProperties['visibility'],
    '--mei-trigger-anchor-point': anchorPoint.value,
  }));

  const arrowStyle = computed(() => ({
    position: 'absolute' as const,
    left: arrowX.value != null ? `${arrowX.value}px` : undefined,
    top: arrowY.value != null ? `${arrowY.value}px` : undefined,
    visibility: (referenceHidden.value || arrowCenterOffset.value !== 0 ? 'hidden' : undefined) as CSSProperties['visibility'],
  }));

  return { placement, isPositioned, floatingStyle, arrowStyle, update };
}
