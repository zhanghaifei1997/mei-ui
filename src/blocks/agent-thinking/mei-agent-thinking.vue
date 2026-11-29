<script lang="ts">
/**
 * Ported from BoardUI 'components/application/agent-thinking/agent-thinking.tsx' (MIT).
 *
 * Agent Thinking — the agent "thinking" state that sits above a chat composer
 * while a response is being worked on.
 *
 * Four curated variants:
 * - `wave`     dot grid with a diagonal wavefront gliding top-left → bottom-right
 * - `spin`     dot grid with a bright head orbiting the grid clockwise
 * - `stars`    sparkles twinkling in and out with a stagger
 * - `infinity` a comet trail sweeping a figure-eight
 *
 * Every variant pairs the indicator with a shimmering label and an elapsed
 * timer that starts when the loader mounts. Shimmer and CSS animations fall
 * back to static rendering under `prefers-reduced-motion` (see globals.css).
 *
 *   <MeiAgentThinking variant="wave" />
 *   <MeiAgentThinking variant="spin" label="正在搜索文档" />
 */
export type AgentThinkingVariant = 'wave' | 'spin' | 'stars' | 'infinity';
export type AgentThinkingTone = 'subtle' | 'default' | 'primary' | 'accent';

export interface AgentThinkingProps {
  variant?: AgentThinkingVariant;
  /** Status label, e.g. "思考中" or "正在搜索文档". */
  label?: string;
  /** Tone of the indicator + label. Defaults per variant (`stars` is subtle). */
  tone?: AgentThinkingTone;
  /** Animated highlight traveling across the label. */
  shimmer?: boolean;
  /** Elapsed seconds since mount, rendered after the label. */
  showTimer?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onMounted, ref, useAttrs, watchEffect } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentThinking', inheritAttrs: false });

const props = withDefaults(defineProps<AgentThinkingProps>(), { variant: 'wave', label: '思考中', shimmer: true, showTimer: true });
const attrs = useAttrs();

const TONE_COLORS: Record<AgentThinkingTone, string> = {
  subtle: 'var(--mei-color-text-tertiary)',
  default: 'var(--mei-color-text-secondary)',
  primary: 'var(--mei-color-text-primary)',
  accent: 'var(--mei-color-blue-500)',
};

const VARIANT_TONE: Record<AgentThinkingVariant, AgentThinkingTone> = {
  wave: 'default',
  spin: 'default',
  stars: 'subtle',
  infinity: 'default',
};

const color = computed(() => TONE_COLORS[props.tone ?? VARIANT_TONE[props.variant]]);
const isDots = computed(() => props.variant === 'wave' || props.variant === 'spin');

/* ------------------------------------------------------------------- dots */

const DOTS_GRID = 3;
const DOTS_SIZE = 4;
const DOTS_GAP = 2;
const DOTS_TICK_MS = 80;
const DOTS_FADE_MS = 220;
const DOTS_TRAIL = 0.3;
const DOTS_MIN_OPACITY = 0.12;
const DOTS_PHASE_STEP = 1 / 8;

// Static first frame: the resting state under prefers-reduced-motion.
const DOTS_SEED = [0.55, 0.3, 0.15, 0.85, 0.55, 0.3, 1, 0.85, 0.55];

/**
 * How far along the pattern's travel direction each cell sits, in [0, 1).
 * The wave scalar is compressed below 1 so the phase wrap reads as the front
 * leaving the grid and re-entering; the spin angle is naturally cyclic.
 */
function dotScalar(variant: 'wave' | 'spin', col: number, row: number) {
  const m = DOTS_GRID - 1;
  if (variant === 'wave') {
    return ((col + row) / (2 * m)) * (DOTS_GRID / (DOTS_GRID + 1));
  }
  const center = m / 2;
  return (Math.atan2(row - center, col - center) / (2 * Math.PI) + 1) % 1;
}

function dotOpacities(variant: 'wave' | 'spin', phase: number) {
  return Array.from({ length: DOTS_GRID * DOTS_GRID }, (_, i) => {
    const s = dotScalar(variant, i % DOTS_GRID, Math.floor(i / DOTS_GRID));
    // Comet: bright head at the phase front, tail fading behind it.
    const behind = (phase - s + 1) % 1;
    const lit = Math.max(0, 1 - behind / DOTS_TRAIL) ** 1.5;
    return DOTS_MIN_OPACITY + (1 - DOTS_MIN_OPACITY) * lit;
  });
}

const opacities = ref<number[]>(DOTS_SEED);

/* ------------------------------------------------------------------ stars */

const STAR_PERIOD_S = 1.4;
const STAR_SIZE = 14;
const STAR_COUNT = 5;
const STAR_LAYOUT = [
  { x: 50, y: 46, scale: 1 },
  { x: 18, y: 22, scale: 0.55 },
  { x: 82, y: 26, scale: 0.45 },
  { x: 78, y: 76, scale: 0.55 },
  { x: 22, y: 78, scale: 0.4 },
];
const STAR_PATH = 'M12 0C13 7 17 11 24 12C17 13 13 17 12 24C11 17 7 13 0 12C7 11 11 7 12 0Z';
const starBox = STAR_SIZE * 1.5;

function starStyle(star: (typeof STAR_LAYOUT)[number], index: number) {
  const size = STAR_SIZE * star.scale;
  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${star.x}%`,
    top: `${star.y}%`,
    marginLeft: `${-size / 2}px`,
    marginTop: `${-size / 2}px`,
    animationDuration: `${STAR_PERIOD_S}s`,
    animationDelay: `${(index * STAR_PERIOD_S * 0.7) / STAR_COUNT}s`,
  };
}

/* --------------------------------------------------------------- infinity */

const INFINITY_WIDTH = 32;
const INFINITY_TRAIL = 11;
const INFINITY_STROKE = 2.75;
const INFINITY_DURATION_S = 1.2;
const INFINITY_PATH = 'M28 14C33 5 47 5 47 14C47 23 33 23 28 14C23 5 9 5 9 14C9 23 23 23 28 14Z';
// The figure-eight spans x 9-47 of the 56-wide viewBox, so the svg box carries
// ~4px of dead space per side at this width; pull it back in so the label
// sits at the loader's real gap.
const infinityStyle = { width: `${INFINITY_WIDTH}px`, height: `${INFINITY_WIDTH / 2}px`, margin: '0 -4px' };

/* ------------------------------------------------------------------ timer */

const elapsed = ref(0);

onMounted(() => {
  // Started inside onMounted so the clocks only exist in the browser; each
  // effect is bound to the component and its cleanup runs on unmount.
  watchEffect((onCleanup) => {
    if (!isDots.value) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let phase = 0;
    const id = window.setInterval(() => {
      phase = (phase + DOTS_PHASE_STEP) % 1;
      opacities.value = dotOpacities(props.variant === 'spin' ? 'spin' : 'wave', phase);
    }, DOTS_TICK_MS);
    onCleanup(() => window.clearInterval(id));
  });

  // The timer starts when it first shows, as upstream's ElapsedTimer does on mount
  watchEffect((onCleanup) => {
    if (!props.showTimer) return;
    const started = performance.now();
    elapsed.value = 0;
    const id = window.setInterval(() => {
      elapsed.value = (performance.now() - started) / 1000;
    }, 100);
    onCleanup(() => window.clearInterval(id));
  });
});

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div
    v-bind="restAttrs"
    role="status"
    :class="cx('flex items-center gap-2.5', attrs.class as string | undefined)"
    :style="{ color, '--mei-bui-agent-thinking-tone': color }"
  >
    <span
      v-if="isDots"
      aria-hidden="true"
      class="grid shrink-0"
      :style="{ gridTemplateColumns: `repeat(${DOTS_GRID}, ${DOTS_SIZE}px)`, gap: `${DOTS_GAP}px` }"
    >
      <span
        v-for="(opacity, index) in opacities"
        :key="index"
        class="rounded-[1px] bg-current"
        :style="{ width: `${DOTS_SIZE}px`, height: `${DOTS_SIZE}px`, opacity, transition: `opacity ${DOTS_FADE_MS}ms ease` }"
      />
    </span>

    <span
      v-else-if="props.variant === 'stars'"
      aria-hidden="true"
      class="bui-agent-thinking-stars relative block shrink-0"
      :style="{ width: `${starBox}px`, height: `${starBox}px` }"
    >
      <svg
        v-for="(star, index) in STAR_LAYOUT.slice(0, STAR_COUNT)"
        :key="index"
        viewBox="0 0 24 24"
        class="bui-agent-thinking-star absolute"
        :style="starStyle(star, index)"
      >
        <path :d="STAR_PATH" fill="currentColor" />
      </svg>
    </span>

    <svg v-else aria-hidden="true" viewBox="0 0 56 28" class="shrink-0" :style="infinityStyle">
      <path :d="INFINITY_PATH" fill="none" stroke="currentColor" :stroke-width="INFINITY_STROKE" opacity="0.15" />
      <path
        :d="INFINITY_PATH"
        pathLength="100"
        fill="none"
        stroke="currentColor"
        :stroke-width="INFINITY_STROKE"
        stroke-linecap="round"
        :stroke-dasharray="`${INFINITY_TRAIL} ${100 - INFINITY_TRAIL}`"
        class="bui-agent-thinking-comet"
        :style="{ animationDuration: `${INFINITY_DURATION_S}s` }"
      />
    </svg>

    <span :aria-label="props.label" :class="cx('text-body-medium', props.shimmer && 'bui-agent-thinking-label')">
      {{ props.label }}
    </span>
    <span v-if="props.showTimer" class="font-mono text-caption-1-regular text-text-tertiary tabular-nums">
      {{ elapsed.toFixed(1) }} 秒
    </span>
  </div>
</template>
