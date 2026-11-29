<script lang="ts">
/**
 * Ported from BoardUI `components/base/notification/notification.tsx` (`Notification`, MIT).
 *
 * A notification card: a status icon (or an avatar), a title with an optional
 * timestamp and description, optional action buttons, a close button, and —
 * with `autoDismissDuration` — a 3px blue countdown bar along the bottom edge
 * that empties over exactly that time.
 *
 *   <MeiNotification status="success" title="Deployment finished" description="…" timestamp="2m ago" />
 *   <MeiNotification :avatar="{ src, alt }" presence="online" title="…" :actions="[{ label: 'Reply' }]" />
 *
 * `paused` holds the countdown and its bar (e.g. while the pointer or focus is
 * in a toast stack); it resumes where it stopped. The close button plays the
 * exit animation; `@dismiss` fires once it has left the screen. `dismissed`
 * does the same from outside.
 *
 * `introDelay` opts into an entrance — blur + fade + scale up from 0.97,
 * rising 12px into place — after the given delay (seconds).
 */
export interface NotificationProps {
  title?: string;
  description?: string;
  timestamp?: string;
  status?: NotificationStatus;
  /** Custom leading icon. Defaults to the icon associated with `status`. */
  icon?: IconComponent;
  /** Avatar leading visual. When set, it takes precedence over `icon`. */
  avatar?: NotificationAvatar;
  /** Optional small BoardUI action buttons rendered below the message. */
  actions?: NotificationAction[];
  dismissible?: boolean;
  closeLabel?: string;
  /** Automatically dismiss after this many milliseconds. */
  autoDismissDuration?: number;
  /** Hold the auto-dismiss countdown and its bar. The countdown resumes where it stopped. */
  paused?: boolean;
  /** Dismiss from outside: plays the exit animation, then emits `dismiss`. */
  dismissed?: boolean;
  /** Optional entrance delay in seconds. */
  introDelay?: number;
}

export type NotificationAvatar = {
  src?: string;
  alt?: string;
  initials?: string;
  color?: AvatarColor;
  presence?: 'online' | 'busy' | 'offline';
};

export interface NotificationAction {
  label: string;
  onClick?: () => void;
  variant?: ButtonVariant;
}

const STATUS_ICON: Record<NotificationStatus, IconComponent> = {
  neutral: RiNotification3Fill,
  information: RiInformationFill,
  success: RiCheckboxCircleFill,
  error: RiErrorWarningFill,
};
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, watch } from 'vue';
import {
  RiCheckboxCircleFill,
  RiErrorWarningFill,
  RiInformationFill,
  RiNotification3Fill,
} from '@/icons/generated/index';
import type { IconComponent } from '@/icons/create-icon';
import { cx } from '@/utils/cx';
import type { AvatarColor } from '@/base/avatar/mei-avatar.vue';
import type { ButtonVariant } from '@/base/buttons/button-styles';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiCloseButton from '@/base/buttons/mei-close-button.vue';
import { NOTIFICATION_DEFAULTS, notificationStyles, type NotificationStatus } from './notification-styles';

defineOptions({ name: 'MeiNotification', inheritAttrs: false });

const props = withDefaults(defineProps<NotificationProps>(), NOTIFICATION_DEFAULTS);
const emit = defineEmits<{ dismiss: [] }>();
const attrs = useAttrs();

const dismissedState = ref(false);
const dismissed = computed(() => props.dismissed || dismissedState.value);
const Icon = computed(() => props.icon ?? STATUS_ICON[props.status]);
const hasIntro = computed(() => props.introDelay !== undefined);
const introDelayMs = computed(() => (props.introDelay ?? 0) * 1000);
const timed = computed(() => Boolean(props.autoDismissDuration && props.autoDismissDuration > 0));

// The countdown bar runs as one native Web Animation so `paused` can hold
// and resume it in step with the timer below.
const barRef = ref<HTMLElement | null>(null);
let bar: Animation | null = null;
let remaining = (props.autoDismissDuration ?? 0) + introDelayMs.value;
let timer: number | undefined;

// The bar is drawn once its element is there (it is only there after the card mounts), and
// again from the start for a new countdown.
watch(
  [timed, () => props.autoDismissDuration, introDelayMs, barRef],
  () => {
    bar?.cancel();
    bar = null;
    const element = barRef.value;
    if (!timed.value || !element) return;
    bar = element.animate(
      [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }],
      { duration: props.autoDismissDuration, delay: introDelayMs.value, easing: 'linear', fill: 'forwards' },
    );
  },
  { flush: 'post' },
);

// The timer starts when the card mounts (the watcher runs at once, as an effect would),
// restarts with what is left when a pause ends, and from the top for a new duration.
watch(
  [timed, () => props.autoDismissDuration, introDelayMs, () => props.paused, dismissed],
  ([isTimed, duration, delay, paused, isDismissed], previous, onCleanup) => {
    if (!isTimed || isDismissed) return;
    if (!previous || previous[1] !== duration || previous[2] !== delay) remaining = (duration ?? 0) + delay;
    if (paused) {
      bar?.pause();
      return;
    }
    bar?.play();
    const startedAt = performance.now();
    timer = window.setTimeout(() => (dismissedState.value = true), remaining);
    onCleanup(() => {
      window.clearTimeout(timer);
      remaining = Math.max(0, remaining - (performance.now() - startedAt));
    });
  },
  { flush: 'post', immediate: true },
);
onBeforeUnmount(() => {
  window.clearTimeout(timer);
  bar?.cancel();
});

// motion/react's keyframes, played with the Web Animations API
const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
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
  play(
    element,
    [
      { opacity: 0, transform: 'translateY(12px) scale(0.97)', filter: 'blur(4px)' },
      { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0px)' },
    ],
    { duration: 250, delay: introDelayMs.value, easing: 'ease-out', fill: 'backwards' },
    done,
  );
};
const onLeave = (element: Element, done: () => void) => {
  play(
    element,
    [
      { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0px)' },
      { opacity: 0, transform: 'translateY(8px) scale(0.96)', filter: 'blur(3px)' },
    ],
    { duration: 180, easing: 'ease-out' },
    done,
  );
};

const visualClasses = computed(() => cx(notificationStyles.visual, notificationStyles.status[props.status]));
const avatarClasses = computed(() =>
  props.avatar?.presence
    ? cx('absolute end-0 bottom-0 size-3 rounded-full border-2 border-background-primary-default', notificationStyles.presence[props.avatar.presence])
    : undefined,
);
const actionVariant = (index: number) => props.actions?.[index]?.variant ?? (index === 0 ? 'secondary' : 'primary');

const classes = computed(() => cx(notificationStyles.card, attrs.class as string | undefined));
// An error is announced as an alert, everything else as a status
const role = computed(() => (attrs.role as string | undefined) ?? (props.status === 'error' ? 'alert' : 'status'));
const restAttrs = computed(() => {
  const { class: _class, role: _role, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <Transition :css="false" appear @enter="onEnter" @leave="onLeave" @after-leave="emit('dismiss')">
    <div v-if="!dismissed" v-bind="restAttrs" :role="role" :class="classes">
      <span v-if="props.avatar" class="relative shrink-0">
        <MeiAvatar :src="props.avatar.src" :alt="props.avatar.alt" :initials="props.avatar.initials" :color="props.avatar.color" size="lg" class="size-10" />
        <span v-if="props.avatar.presence" aria-hidden="true" :class="avatarClasses" />
      </span>
      <span v-else :class="visualClasses">
        <component :is="Icon" :class="notificationStyles.icon" aria-hidden="true" />
      </span>

      <div :class="notificationStyles.content">
        <div :class="notificationStyles.header">
          <p :class="notificationStyles.title"><slot>{{ props.title }}</slot></p>
          <span v-if="props.timestamp" :class="notificationStyles.timestamp">{{ props.timestamp }}</span>
        </div>
        <p v-if="props.description" :class="notificationStyles.description"><slot name="description">{{ props.description }}</slot></p>

        <div v-if="props.actions?.length" :class="notificationStyles.actions">
          <MeiButton
            v-for="(action, index) in props.actions"
            :key="index"
            size="small"
            :variant="actionVariant(index)"
            @click="action.onClick?.()"
          >
            {{ action.label }}
          </MeiButton>
        </div>
      </div>

      <MeiCloseButton v-if="props.dismissible" size="xs" :aria-label="props.closeLabel" :class="notificationStyles.close" @click="dismissedState = true" />

      <span
        v-if="timed"
        ref="barRef"
        aria-hidden="true"
        class="absolute inset-x-0 bottom-0 h-[3px] origin-left rtl:origin-right bg-accent-600"
      />
    </div>
  </Transition>
</template>
