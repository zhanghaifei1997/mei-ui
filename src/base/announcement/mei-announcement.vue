<script lang="ts">
/**
 * Ported from BoardUI `components/base/announcement/announcement.tsx` (MIT).
 *
 * Figma source: Board UI → "Event card" (node 3718:2317).
 *
 * A compact announcement / onboarding card sized for the sidebar (fills its
 * container — 236px inside the 260px sidebar). Structure, 1:1 with Figma:
 *
 *   card            flex-col, gap 12, p 12, radius 12, border, white, no shadow
 *   ├─ content      flex-col, gap 4
 *   │  ├─ icon      shield-star-fill, 20×20
 *   │  ├─ close     MeiCloseButton size="xs" (absolute, top-right)
 *   │  └─ text      flex-col, gap 2
 *   │     ├─ title  Body 1/Medium (14/20), text/primary
 *   │     └─ desc   Body 2/Medium (13/18), text/secondary
 *   └─ action       MeiButton secondary / small, full width
 *
 *   <MeiAnnouncement title="Two new components" description="…" action-label="See what's new" dismissible
 *                    @action="…" @close="…" />
 *
 * Everything after the title is optional: `description` omitted → title only;
 * `actionLabel` omitted → no CTA button; `dismissible` false → no close button.
 *
 * Dismissal is self-managed: clicking the close button plays a soft blur +
 * scale-down (0.85) exit, then unmounts and emits `close`. The leading `icon`
 * defaults to the shield used in the frame; pass any icon component.
 *
 * `introDelay` opts into a matching entrance: blur + fade + scale up from
 * 0.85, rising 15px up from below into place, after the given delay (seconds).
 * Off by default (card just appears) — set it for placements where the banner
 * should call attention after the surrounding UI has settled.
 */
export interface AnnouncementProps {
  title?: string;
  description?: string;
  /** Leading icon. Defaults to the shield-star from the Figma frame. */
  icon?: IconComponent;
  /** CTA label. When set, a full-width secondary button is rendered. */
  actionLabel?: string;
  /** Show a dismiss button in the top-right corner. */
  dismissible?: boolean;
  /** Accessible name for the dismiss button. */
  closeLabel?: string;
  /**
   * Seconds to wait before playing the blur/fade/scale-up entrance. Omit to
   * skip the entrance entirely (card just appears).
   */
  introDelay?: number;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import { RiShieldStarFill } from '@/icons/generated/index';
import type { IconComponent } from '@/icons/create-icon';
import { cx, sortCx } from '@/utils/cx';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiCloseButton from '@/base/buttons/mei-close-button.vue';

defineOptions({ name: 'MeiAnnouncement', inheritAttrs: false });

const props = withDefaults(defineProps<AnnouncementProps>(), { dismissible: false, closeLabel: '关闭', icon: undefined });
const emit = defineEmits<{ action: []; close: [] }>();
const slots = defineSlots<{ default?: () => unknown; description?: () => unknown }>();
const attrs = useAttrs();

const dismissed = ref(false);
const hasIntro = computed(() => props.introDelay !== undefined);

const styles = sortCx({
  card: ['relative flex w-full flex-col items-start gap-3 p-3', 'rounded-xl border border-border-button-default bg-background-primary-default'].join(' '),
  content: 'flex w-full flex-col items-start gap-1',
  icon: 'size-5 shrink-0 text-foreground-icon-secondary',
  close: 'absolute end-3 top-3',
  text: 'flex w-full flex-col items-start gap-0.5',
  title: 'w-full text-body-medium text-text-primary',
  description: 'w-full text-body-2-medium text-text-secondary',
});

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// motion/react's keyframes, played with the Web Animations API
const ENTER = [
  { opacity: 0, transform: 'translateY(15px) scale(0.85)', filter: 'blur(6px)' },
  { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0px)' },
];
const LEAVE = [
  { opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' },
  { opacity: 0, transform: 'scale(0.85)', filter: 'blur(6px)' },
];
const play = (element: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions, done: () => void) => {
  if (prefersReducedMotion()) {
    done();
    return;
  }
  const animation = (element as HTMLElement).animate(keyframes, options);
  animation.onfinish = done;
};
const onEnter = (element: Element, done: () => void) => {
  if (!hasIntro.value) {
    done();
    return;
  }
  play(element, ENTER, { duration: 250, delay: (props.introDelay ?? 0) * 1000, easing: 'ease-out', fill: 'backwards' }, done);
};
const onLeave = (element: Element, done: () => void) => {
  play(element, LEAVE, { duration: 250, easing: 'ease-in-out' }, done);
};

const hasTitle = computed(() => Boolean(slots.default) || props.title != null);
const hasDescription = computed(() => Boolean(slots.description) || props.description != null);

const classes = computed(() => cx(styles.card, attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <Transition :css="false" appear @enter="onEnter" @leave="onLeave" @after-leave="emit('close')">
    <div v-if="!dismissed" v-bind="restAttrs" :class="classes">
      <div :class="styles.content">
        <component :is="props.icon ?? RiShieldStarFill" :class="styles.icon" aria-hidden="true" />

        <MeiCloseButton
          v-if="props.dismissible"
          size="xs"
          :aria-label="props.closeLabel"
          :class="styles.close"
          @click="dismissed = true"
        />

        <div :class="styles.text">
          <p v-if="hasTitle" :class="styles.title"><slot>{{ props.title }}</slot></p>
          <p v-if="hasDescription" :class="styles.description"><slot name="description">{{ props.description }}</slot></p>
        </div>
      </div>

      <MeiButton v-if="props.actionLabel" variant="secondary" size="small" class="w-full" @click="emit('action')">
        {{ props.actionLabel }}
      </MeiButton>
    </div>
  </Transition>
</template>
