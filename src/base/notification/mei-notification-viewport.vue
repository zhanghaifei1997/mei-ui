<script lang="ts">
/**
 * Ported from BoardUI `components/base/notification/notification.tsx` (`NotificationViewport`, MIT).
 *
 * Viewport-level notification region. Anchor the stack to any corner or
 * horizontal center with `position`; children with stable keys move smoothly
 * (a spring-like FLIP transition) as notifications enter and leave.
 *
 *   <MeiNotificationViewport position="bottom-end">
 *     <MeiNotification v-for="item in items" :key="item.id" … />
 *   </MeiNotificationViewport>
 *
 * Portalled as its own MeiUI island, so it works anywhere in the tree and
 * follows the island's theme, variables and font. Where it is portalled is the
 * island's `portal`: under `<body>` it is fixed to a viewport corner; inside a
 * container of the host's it anchors to that container instead.
 */
export interface NotificationViewportProps {
  /** Edge or corner where the notification stack is anchored. Default `bottom-end`. */
  position?: NotificationPosition;
  /** Accessible name of the region. Default "通知". */
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { slotVNodes } from '@/utils/vnode';
import { useDirection } from '@/foundations/direction/direction';
import { useContainerOverlay, useIslandRoot, usePortalTarget } from '@/aria/island';
import { VIEWPORT_POSITION, type NotificationPosition } from './notification-styles';

defineOptions({ name: 'MeiNotificationViewport', inheritAttrs: false });

const props = withDefaults(defineProps<NotificationViewportProps>(), { position: 'bottom-end', ariaLabel: '通知' });
const attrs = useAttrs();
const slots = defineSlots<{ default?: () => unknown }>();
const direction = useDirection();
const island = useIslandRoot();
const portal = usePortalTarget();
const inContainer = useContainerOverlay();

const classes = computed(() =>
  cx(
    'mei-ui mei-island',
    island.class.value,
    'pointer-events-none z-(--z-index-overlay) flex w-[min(400px,calc(100vw-24px))] flex-col gap-3',
    // Fixed to the viewport under <body>; anchored to the host's container inside one
    inContainer.value ? 'absolute' : 'fixed',
    VIEWPORT_POSITION[props.position as NotificationPosition],
    attrs.class as string | undefined,
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return { ...rest, ...island.data.value };
});
</script>

<template>
  <Teleport :to="portal.to" :disabled="portal.disabled" :defer="portal.defer">
    <div v-bind="restAttrs" :dir="direction" :aria-label="props.ariaLabel" :class="classes" :style="island.style.value">
      <!-- Each child gets a wrapper so the group can move them with a FLIP transition
           while the cards run their own enter and exit. -->
      <TransitionGroup name="mei-notification">
        <div v-for="(node, index) in slotVNodes(slots.default)" :key="node.key ?? index" class="pointer-events-auto w-full">
          <component :is="node" />
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
