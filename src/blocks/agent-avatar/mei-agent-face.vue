<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * An agent's face: two eyes, eyebrows, a mouth — the moods of AGENT_FACES.
 * Drawn in ink on whatever it is laid over, so the same face serves the large
 * avatar and the small mood buttons.
 *
 * Internal: use it through MeiAgentAvatar and MeiAgentCreator.
 */
import type { AgentBrow, AgentFace, AgentEye, AgentFaceAnchor } from './avatar-shapes';
import { agentFace } from './avatar-shapes';

export interface AgentFaceProps {
  face?: AgentFace;
  /** Where the face sits on the sheet's 100 × 100 sheet. */
  anchor?: AgentFaceAnchor;
  /** Blink now and then. */
  animated?: boolean;
  /** The mouth opens and closes, as in speech. */
  talking?: boolean;
  /** The part of the sheet to draw, as a viewBox; the face fills it. Default the whole sheet. */
  view?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiAgentFace' });

const props = withDefaults(defineProps<AgentFaceProps>(), {
  face: undefined,
  anchor: () => ({ x: 50, y: 51, scale: 1 }),
  animated: false,
  talking: false,
  view: '0 0 100 100',
});

const spec = computed(() => agentFace(props.face));
const anchorTransform = computed(() => `translate(${props.anchor.x} ${props.anchor.y}) scale(${props.anchor.scale}) translate(-50 -50)`);
const eyes = computed(() => [
  { key: 'left', value: spec.value.left, x: 38 },
  { key: 'right', value: spec.value.right, x: 62 },
] as const);
/** While the eyes wander (the avatar's `lookAt`) each runs on its own clock, so they move independently. */
const WANDER_LEFT = { animationDuration: '6.4s', animationDelay: '-1.2s' };
const WANDER_RIGHT = { animationDuration: '7.6s', animationDelay: '-4.1s' };

/** The eyes sit at (38, 48) and (62, 48); each is moved from there. */
const eyeTransform = (eye: AgentEye, x: number) => {
  if (eye.kind === 'arc') return `translate(${x + eye.dx} ${48 + eye.dy})`;
  const tilt = `rotate(${eye.tilt})`;
  return eye.kind === 'line' ? `translate(${x + eye.dx} ${48 + eye.dy}) ${tilt}` : `translate(${x + eye.dx} ${48 + eye.dy}) ${tilt} scale(${eye.wide} ${eye.tall})`;
};

/** A brow turns about its inner end: the left one's is (44, 33), the right one's (56, 33). */
const browTransform = (brow: AgentBrow, x: number, y: number) => `rotate(${brow.tilt} ${x} ${y}) translate(0 ${brow.lift})`;

const TALKING_MOUTH = 'M50 62.5a4.4 5.4 0 1 0 0 10.8a4.4 5.4 0 1 0 0-10.8Z';
const mouthPath = computed(() => {
  const mouth = spec.value.mouth;
  const dx = mouth.dx;
  const dy = mouth.dy;
  switch (mouth.kind) {
    case 'smile':
      return `M${41 + dx} ${63.5 + dy}Q${50 + dx} ${72 + dy} ${59 + dx} ${63.5 + dy}`;
    case 'grin':
      return `M${38.5 + dx} ${61.5 + dy}H${61.5 + dx}Q${59 + dx} ${76 + dy} ${50 + dx} ${76 + dy}Q${41 + dx} ${76 + dy} ${38.5 + dx} ${61.5 + dy}Z`;
    case 'flat':
      return `M${43 + dx} ${66.5 + dy}Q${50 + dx} ${68 + dy} ${57 + dx} ${66.5 + dy}`;
    case 'frown':
      return `M${41.5 + dx} ${69 + dy}Q${50 + dx} ${61.5 + dy} ${58.5 + dx} ${69 + dy}`;
    case 'oh':
      return `M${50 + dx} ${62.5 + dy}a4.4 5.4 0 1 0 0 10.8a4.4 5.4 0 1 0 0-10.8Z`;
    case 'wavy':
      return `M${41 + dx} ${67.5 + dy}Q${45.5 + dx} ${63.5 + dy} ${50 + dx} ${66.5 + dy}T${59 + dx} ${65.5 + dy}`;
    default:
      return `M${41.5 + dx} ${67.5 + dy}Q${50 + dx} ${71 + dy} ${58.5 + dx} ${63.5 + dy}`;
  }
});
const mouthIsFilled = computed(() => spec.value.mouth.kind === 'grin' || spec.value.mouth.kind === 'oh');
</script>

<template>
  <svg class="mei-agent-face" :class="cx(props.animated && 'mei-agent-blinking', props.talking && 'mei-agent-talking')" :viewBox="props.view" width="100%" height="100%" overflow="visible" focusable="false" aria-hidden="true">
    <Transition name="mei-agent-face" mode="out-in">
      <g :key="spec.id" :transform="anchorTransform">
        <g class="mei-agent-face-drawing">
          <g class="mei-agent-brows">
            <path v-if="spec.brows?.left" d="M30 34Q37 30.5 44 33" :transform="browTransform(spec.brows.left, 44, 33)" class="mei-agent-ink-stroke" />
            <path v-if="spec.brows?.right" d="M56 33Q63 30.5 70 34" :transform="browTransform(spec.brows.right, 56, 33)" class="mei-agent-ink-stroke" />
          </g>

          <g v-for="eye in eyes" :key="eye.key" class="mei-agent-eye-look" :style="eye.key === 'left' ? WANDER_LEFT : WANDER_RIGHT">
            <g class="mei-agent-eye" :transform="eyeTransform(eye.value, eye.x)">
              <g v-if="eye.value.kind === 'open'" class="mei-agent-lid">
                <rect x="-3.9" y="-8.6" width="7.8" height="17.2" rx="3.9" class="mei-agent-ink" />
              </g>
              <path v-else-if="eye.value.kind === 'arc'" :d="eye.value.flip ? 'M-7 -1.5Q0 6 7 -1.5' : 'M-7 1.5Q0 -6 7 1.5'" class="mei-agent-ink-stroke" />
              <path v-else d="M-7.5 0H7.5" class="mei-agent-ink-stroke" />
            </g>
          </g>

          <g class="mei-agent-mouth">
            <path v-if="props.talking" :d="TALKING_MOUTH" class="mei-agent-ink" />
            <path v-else :d="mouthPath" class="mei-agent-ink-stroke" :class="mouthIsFilled && 'mei-agent-ink'" />
          </g>

          <g v-if="spec.blush" class="mei-agent-blush">
            <ellipse cx="27.5" cy="59.5" rx="6" ry="3.6" />
            <ellipse cx="72.5" cy="59.5" rx="6" ry="3.6" />
          </g>
          <g v-if="spec.doze" class="mei-agent-doze">
            <path d="M64 24h7l-7 7h7" class="mei-agent-ink-stroke" />
            <path d="M76 13h5l-5 5h5" class="mei-agent-ink-stroke" />
          </g>
        </g>
      </g>
    </Transition>
  </svg>
</template>
