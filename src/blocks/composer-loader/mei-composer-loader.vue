<script lang="ts">
/**
 * Ported from BoardUI 'components/application/composer-loader/composer-loader.tsx' (MIT).
 *
 * Composer Loader — a loading state that wraps a chat composer while the agent
 * works: an iridescent light band orbiting the pill's rim with a soft bloom
 * bleeding inward.
 *
 * The band is dash segments on an SVG stroke of the pill shape
 * (pathLength-normalized, so it travels at constant speed and bends around
 * the end caps), drawn at three scales — crisp line, tight glow, wide bloom —
 * with the sharp line leading and every soft layer's head pulled back behind
 * the tip.
 *
 * The component paints the pill surface itself and layers the light above
 * it, so the wrapped composer must not paint its own background:
 *
 *   <MeiComposerLoader :active="isWaitingForReply">
 *     <MyComposer class="bg-transparent shadow-none" />
 *   </MeiComposerLoader>
 *
 * `active` fades the whole effect in and out (450ms), so toggling it on
 * send / reply reads as the composer lighting up rather than snapping.
 */

/** CSS `mix-blend-mode` values. Written out instead of borrowed from Vue's
 *  `CSSProperties`: that type comes from `csstype`, a transitive dependency
 *  the emitted declarations must not have to name. */
export type ComposerLoaderBlend =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity'
  | 'plus-lighter';

export interface ComposerLoaderProps {
  /** Show the light. Fades in/out — flip it while awaiting a response. Default true. */
  active?: boolean;
  /** Four gradient colors, spread across the pill left → right. */
  colors?: [string, string, string, string];
  /** Seconds per full lap. Default 4.5. */
  speed?: number;
  /** Overall light opacity. Default 0.7. */
  intensity?: number;
  /** How far the bloom bleeds inward from the rim, px. Default 16. */
  bloom?: number;
  /** Bloom layer opacity. Default 0.3. */
  bloomStrength?: number;
  /** How much of the perimeter the band occupies, degrees (of 360). Default 120. */
  arc?: number;
  /** Reverse the travel direction. */
  reverse?: boolean;
  /** Corner radius, px. Defaults to a full pill. */
  radius?: number;
  /** Width of the crisp line, px; the tight glow scales with it. Default 2.5. */
  line?: number;
  /** Draw the wide bloom alone, no line or tight glow: a soft wash for a beam to lead. */
  bloomOnly?: boolean;
  /** Paint the pill surface behind the light (on by default). */
  surface?: boolean;
  /**
   * Fade the band's two ends instead of cutting them, 0–1: the fraction of
   * the band's length that ramps. Each layer is stacked as shorter, centred
   * copies at a fraction of its opacity; the blur melts the steps together.
   */
  taper?: number;
  /** How the light composites over what is beneath, e.g. `screen` to read as light on a surface. */
  blend?: ComposerLoaderBlend;
  /**
   * Moves the band forward along the lap, as a fraction of the perimeter
   * (0–1). Lets two loaders on one pill line up: a short beam with `offset`
   * equal to the difference of the two arcs (as fractions) leads a wider glow
   * tip to tip.
   */
  offset?: number;
}

const DEFAULT_COLORS: [string, string, string, string] = ['#5eead4', '#46baec', '#e633a4', '#00faa7'];
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useAttrs, useId } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiComposerLoader', inheritAttrs: false });

const props = withDefaults(defineProps<ComposerLoaderProps>(), {
  active: true,
  colors: () => DEFAULT_COLORS,
  speed: 4.5,
  intensity: 0.7,
  bloom: 16,
  bloomStrength: 0.3,
  arc: 120,
  reverse: false,
  radius: undefined,
  line: 2.5,
  bloomOnly: false,
  surface: true,
  taper: 0,
  blend: undefined,
  offset: 0,
});
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const gradientId = `mei-cl-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

const clipRef = ref<HTMLElement | null>(null);
const box = ref({ w: 640, h: 52 });
let observer: ResizeObserver | null = null;

onMounted(() => {
  const el = clipRef.value;
  if (!el) return;
  observer = new ResizeObserver(() => {
    box.value = { w: Math.max(1, el.clientWidth), h: Math.max(1, el.clientHeight) };
  });
  observer.observe(el);
});
onUnmounted(() => observer?.disconnect());

function hexTriplet(hex: string) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/** `1.5` → `1_5`: safe inside an id and a `url(#…)` reference. */
const filterKey = (blur: number) => String(blur).replace('.', '_');

/** One dashed rect of the light: a layer, or one step of a tapered layer. */
interface StrokeRect {
  width: number;
  opacity: number;
  len: number;
  /** The namespaced keyframe — MeiUI renames every `@keyframes` to `mei-*` when it compiles its CSS. */
  animation: string;
  filter: string | undefined;
}

const layers = computed(() => {
  const [c0, c1, c2, c3] = props.colors;
  // Gradient center: pure blend of the middle colors, so the band never
  // washes out to white.
  const mid = `rgb(${hexTriplet(c1).map((v, i) => Math.round((v + hexTriplet(c2)[i]!) / 2)).join(',')})`;

  const band = (props.arc / 360) * 100;
  const rx = props.radius ?? box.value.h / 2;
  const cornerRadius = props.radius ?? 9999;
  const direction = props.reverse ? 'reverse' : 'normal';

  // Path units per px, for pulling each soft layer's head behind the tip.
  // Rounded-rect perimeter: straight runs plus the four corner arcs (for the
  // default pill, rx = h/2 and this reduces to 2(w−h) + πh).
  const cornerR = Math.min(rx, box.value.w / 2, box.value.h / 2);
  const perimeter = Math.max(1, 2 * (box.value.w + box.value.h) - 8 * cornerR + 2 * Math.PI * cornerR);
  const pxUnits = (px: number) => (px * 100) / perimeter;
  // A layer's delay is its phase: the larger the phase, the further BACK
  // along the lap the band sits (a negative delay is a head start). So
  // moving a band forward, `offset` included, means subtracting.
  const dashPhase = (len: number, backPx: number) => (props.reverse ? pxUnits(backPx) : len - band + pxUnits(backPx)) - props.offset * 100;

  // Tapering stacks each layer as shorter, centred copies: the ramp at each
  // end is a staircase with one step per copy, so it takes many copies and
  // a little blur on the crisp line for the steps to melt into a gradient.
  const TAPER_STEPS = 14;
  const CRISP_BLUR = props.taper > 0 ? Math.max(0.5, props.line * 0.8) : 0.5;
  const stroke = (width: number, blur: number, opacity: number, dashLen: number, backPx: number): StrokeRect[] => {
    const copies = props.taper > 0 ? TAPER_STEPS : 1;
    return Array.from({ length: copies }, (_, index) => {
      // Copy 0 is the full band; each next one is shorter and moved forward
      // by half the difference, so all of them share one midpoint and the
      // ends thin out step by step.
      const len = dashLen * (1 - (props.taper * index) / copies);
      const phase = dashPhase(dashLen, backPx) - (dashLen - len) / 2;
      return {
        width,
        opacity: opacity / copies,
        len,
        animation: `mei-bui-composer-loader-dash ${props.speed}s linear ${(phase * props.speed) / 100}s infinite ${direction}`,
        // SVG-native blur, not CSS filter: WebKit (iOS Safari and every iPhone
        // browser) ignores CSS filters on individual SVG elements, which
        // rendered the whole light razor-sharp on phones.
        filter: blur > 0 ? `url(#${gradientId}-b${filterKey(blur)})` : undefined,
      };
    });
  };

  return {
    stops: [
      { offset: '0%', color: c0 },
      { offset: '30%', color: c1 },
      { offset: '50%', color: mid },
      { offset: '70%', color: c2 },
      { offset: '100%', color: c3 },
    ],
    // One feGaussianBlur per blur radius the layers use
    blurs: [14, 6, CRISP_BLUR],
    rx,
    // wide bloom bleeding inward (outer half clipped by the pill) · tight glow · crisp refraction line, tip leading
    rects: [
      ...(props.bloom > 0 ? stroke(props.bloom * 2, 14, props.bloomStrength, band * 0.9, props.bloom + 16) : []),
      ...(!props.bloomOnly ? stroke(props.line * 3.2, 6, 0.8, band * 0.95, 10) : []),
      ...(!props.bloomOnly ? stroke(props.line, CRISP_BLUR, 1, band, 0) : []),
    ],
  };
});

const cornerRadius = computed(() => props.radius ?? 9999);

const surfaceStyle = computed(() => ({ borderRadius: `${cornerRadius.value}px` }));
const clipStyle = computed(() => ({
  borderRadius: `${cornerRadius.value}px`,
  opacity: props.active ? 1 : 0,
  transition: 'opacity 450ms ease',
  mixBlendMode: props.blend,
}));
</script>

<template>
  <div v-bind="restAttrs" :class="cx('relative', attrs.class as string | undefined)">
    <span
      v-if="props.surface"
      aria-hidden="true"
      class="absolute inset-0 bg-background-primary-default shadow-xs"
      :style="surfaceStyle"
    />

    <span ref="clipRef" aria-hidden="true" class="pointer-events-none absolute inset-0 overflow-hidden" :style="clipStyle">
      <svg width="100%" height="100%" :viewBox="`0 0 ${box.w} ${box.h}`" preserveAspectRatio="none" :style="{ opacity: props.intensity }">
        <defs>
          <linearGradient :id="gradientId" x1="0" y1="0" x2="1" y2="0">
            <stop v-for="stop in layers.stops" :key="stop.offset" :offset="stop.offset" :stop-color="stop.color" />
          </linearGradient>
          <!-- The filter region is widened well past the stroke so the blur never clips at its bounds -->
          <filter
            v-for="blur in layers.blurs"
            :key="blur"
            :id="`${gradientId}-b${filterKey(blur)}`"
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feGaussianBlur :stdDeviation="blur" />
          </filter>
        </defs>
        <rect
          v-for="(rect, index) in layers.rects"
          :key="index"
          x="0"
          y="0"
          :width="box.w"
          :height="box.h"
          :rx="layers.rx"
          pathLength="100"
          fill="none"
          :stroke="`url(#${gradientId})`"
          :stroke-width="rect.width"
          stroke-linecap="round"
          :stroke-dasharray="`${rect.len} ${100 - rect.len}`"
          class="bui-composer-loader-rect"
          :filter="rect.filter"
          :style="{ opacity: rect.opacity, animation: rect.animation }"
        />
      </svg>
    </span>

    <div class="relative"><slot /></div>
  </div>
</template>
