<script lang="ts">
/**
 * Ported from BoardUI `components/base/spinner/spinner.tsx` (MIT).
 *
 * One scale of the light: a conic arc masked to a ring, blurred by its wrapper.
 * Internal to MeiSpinnerGlyph.
 */
export interface ArcProps {
  box: number;
  line: number;
  /** Ring thickness, px. */
  width: number;
  blur: number;
  opacity: number;
  /** Arc length in degrees; the head sits at 12 o'clock before the turn. */
  arc: number;
  /** Degrees this layer trails the crisp head. */
  lag: number;
}
</script>

<script setup lang="ts">
import { computed, type CSSProperties } from 'vue';

defineOptions({ name: 'MeiSpinnerArc' });

const props = defineProps<ArcProps>();

const center = computed(() => props.box / 2 - props.line / 2);
const inner = computed(() => center.value - props.width / 2);
const outer = computed(() => center.value + props.width / 2);
// The wrapper is grown to hold the ring plus its blur, so nothing clips.
const bleed = computed(() => Math.max(0, outer.value + props.blur * 2 - props.box / 2));
const ring = computed(
  () =>
    `radial-gradient(circle, transparent ${inner.value}px, #000 ${inner.value + 0.5}px, #000 ${outer.value - 0.5}px, transparent ${outer.value}px)`,
);
const wrapperStyle = computed<CSSProperties>(
  () =>
    ({
      inset: `${-bleed.value}px`,
      filter: props.blur > 0 ? `blur(${props.blur}px)` : undefined,
      opacity: props.opacity,
      rotate: `${-props.lag}deg`,
    }) as CSSProperties,
);
const arcStyle = computed(() => ({
  background: `conic-gradient(transparent ${360 - props.arc}deg, currentColor 360deg)`,
  maskImage: ring.value,
  WebkitMaskImage: ring.value,
}));
</script>

<template>
  <span aria-hidden="true" class="absolute" :style="wrapperStyle">
    <span class="absolute inset-0" :style="arcStyle" />
  </span>
</template>
