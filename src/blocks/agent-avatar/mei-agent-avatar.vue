<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented behaviour and the rendered look of BoardUI Pro's AgentAvatar.
 *
 * An agent cut out of paper: one of nine shapes, in a paper colour, with a
 * face for each mood. Drawn as SVG — a second and a third sheet show under the
 * first for the paper's edge, a fine grain lies over the top. Left alone it
 * floats gently and blinks now and then; while it speaks (`talking`) its mouth
 * moves.
 *
 *   <MeiAgentAvatar shape="cloud" face="happy" color="peach" :size="40" label="云工程师" />
 *   <MeiAgentAvatar :shape="profile.shape" :face="profile.face" :color="profile.color" talking />
 *
 * `color` is one of AVATAR_COLORS by id, or any CSS colour of the host's own.
 *
 * `config` sets the paper's fold and the eyes' idle gaze; every field defaults
 * to FOLD_CONFIG's: `foldShape` is how the sheets under the top one sit,
 * `foldDepth` how far they sit out of line, and `lookAt` whether the eyes
 * stay put, glance around on their own or follow the pointer.
 *
 *   <MeiAgentAvatar shape="cloud" face="happy" color="peach" :size="40" label="云工程师" />
 *   <MeiAgentAvatar :shape="profile.shape" :face="profile.face" :color="profile.color" talking />
 *   <MeiAgentAvatar :config="{ ...FOLD_CONFIG, foldShape: 'slender', foldDepth: 15, lookAt: 'wander' }" :size="162" />
 */
import type { AgentAvatarConfig, AgentFace, AgentShape } from './avatar-shapes';

export interface AgentAvatarProps {
  shape?: AgentShape;
  face?: AgentFace;
  /** A colour of AVATAR_COLORS by id, or any CSS colour. Default "peach". */
  color?: string;
  /** Side length: a number of px, or any CSS length. Default 160. */
  size?: number | string;
  /** The slow float, the blinking and the following. Off when the system asks for less motion. */
  animated?: boolean;
  /** The mouth opens and closes, as while the agent speaks. */
  talking?: boolean;
  /** Accessible name. Without it the avatar is decorative. */
  label?: string;
  /** The paper's fold and the eyes' idle gaze; each field defaults to FOLD_CONFIG's. */
  config?: AgentAvatarConfig;
}
</script>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { cx } from '@/utils/cx';
import { avatarPaper, avatarShape, DEFAULT_AGENT_COLOR, FOLD_CONFIG, foldLayers } from './avatar-shapes';
import MeiAgentFace from './mei-agent-face.vue';

defineOptions({ name: 'MeiAgentAvatar' });

const props = withDefaults(defineProps<AgentAvatarProps>(), {
  shape: undefined,
  face: undefined,
  color: DEFAULT_AGENT_COLOR,
  size: 160,
  animated: true,
  talking: false,
  label: undefined,
  config: undefined,
});

const spec = computed(() => avatarShape(props.shape));
const paper = computed(() => avatarPaper(props.color));
const side = computed(() => (typeof props.size === 'number' ? `${props.size}px` : props.size));
// One set of filter and gradient ids per avatar, so several can share a page
const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

/* config: the fold */

const config = computed<Required<AgentAvatarConfig>>(() => ({ ...FOLD_CONFIG, ...props.config }));
/** The sheets under the top one, outermost first */
const layers = computed(() => foldLayers(config.value));

/* config: the gaze. "follow" tracks the pointer, in sheet units of the 100 the sheet is wide */

const root = ref<HTMLElement | null>(null);
const look = ref({ x: 0, y: 0 });
const onPointerMove = (event: PointerEvent) => {
  const box = root.value?.getBoundingClientRect();
  if (!box || box.width === 0) return;
  const dx = event.clientX - (box.left + box.width / 2);
  const dy = event.clientY - (box.top + box.height / 2);
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return;
  // The eyes reach 2.6 sheet units, and less the closer the pointer is to the centre
  const reach = Math.min(1, distance / (box.width * 0.6)) * 2.6;
  look.value = { x: (dx / distance) * reach, y: (dy / distance) * reach };
};
watch(
  () => [config.value.lookAt, props.animated] as const,
  ([mode, animated], _, onCleanup) => {
    if (mode !== 'follow' || !animated) return;
    window.addEventListener('pointermove', onPointerMove);
    onCleanup(() => window.removeEventListener('pointermove', onPointerMove));
  },
  { immediate: true },
);
</script>

<template>
  <span
    ref="root"
    class="mei-agent-avatar"
    :class="cx(props.animated && 'mei-agent-avatar-float')"
    :data-look-at="config.lookAt"
    :style="{
      '--mei-avatar-paper': paper,
      '--mei-avatar-look-x': `${look.x.toFixed(2)}px`,
      '--mei-avatar-look-y': `${look.y.toFixed(2)}px`,
      width: side,
      height: side,
    }"
    :role="props.label ? 'img' : undefined"
    :aria-label="props.label"
    :aria-hidden="props.label ? undefined : 'true'"
  >
    <svg viewBox="0 0 100 100" width="100%" height="100%" overflow="visible" focusable="false">
      <defs>
        <!-- Paper grain: grey noise clipped to the sheet and laid over it in soft light, so the sheet keeps its colour -->
        <filter :id="`${uid}-grain`" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" base-frequency="0.85" num-octaves="3" seed="11" result="noise" />
          <feColorMatrix in="noise" type="saturate" values="0" result="mono" />
          <!-- Grey around the middle, never black or white: the grain is a texture, not a pattern -->
          <feComponentTransfer in="mono" result="grain-light">
            <feFuncR type="linear" slope="0.75" intercept="0.125" />
            <feFuncG type="linear" slope="0.75" intercept="0.125" />
            <feFuncB type="linear" slope="0.75" intercept="0.125" />
            <feFuncA type="linear" slope="0" intercept="1" />
          </feComponentTransfer>
          <feComposite in="grain-light" in2="SourceAlpha" operator="in" result="grain" />
          <!-- The sheet is the backdrop (in2), the grain the layer over it -->
          <feBlend in="grain" in2="SourceGraphic" mode="soft-light" />
        </filter>
        <linearGradient :id="`${uid}-light`" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity="0.3" />
          <stop offset="0.6" stop-color="#fff" stop-opacity="0" />
          <stop offset="1" stop-color="#000" stop-opacity="0.07" />
        </linearGradient>
      </defs>

      <!-- The sheets under the top one, out of line as the fold has them: the paper's edge -->
      <path v-for="(transform, index) in layers" :key="index" :d="spec.d" class="mei-agent-avatar-edge" :transform="transform" />
      <g :filter="`url(#${uid}-grain)`">
        <path :d="spec.d" class="mei-agent-avatar-top" />
      </g>
      <path :d="spec.d" class="mei-agent-avatar-outline" :fill="`url(#${uid}-light)`" />

      <MeiAgentFace :face="props.face" :anchor="spec.face" :animated="props.animated" :talking="props.talking" />
    </svg>
  </span>
</template>
