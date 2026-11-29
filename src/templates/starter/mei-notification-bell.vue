<script lang="ts">
/**
 * Ported from BoardUI `components/application/app-shell/notification-bell.tsx` (MIT).
 *
 * The header's bell: unread count on the glyph, the notification center in a popover.
 *
 *   <MeiNotificationBell />
 *   <MeiNotificationBell :notifications="inbox" @action="(notification, action) => …" />
 */
import type { NotificationCenterItem } from '@/blocks/notification-center/mei-notification-center.vue';

export interface NotificationBellProps {
  /** The inbox. The starter's five notifications by default; the unread ones are counted. */
  notifications?: NotificationCenterItem[];
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiNotificationCenter from '@/blocks/notification-center/mei-notification-center.vue';
import MeiPopover from '@/base/popover/mei-popover.vue';
import MeiPopoverTrigger from '@/base/popover/mei-popover-trigger.vue';
import { RiNotificationLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import { STARTER_NOTIFICATIONS } from './starter-nav';

defineOptions({ name: 'MeiNotificationBell', inheritAttrs: false });

const props = withDefaults(defineProps<NotificationBellProps>(), { notifications: () => STARTER_NOTIFICATIONS });
// A button inside a notification was pressed (notification id, action id)
const emit = defineEmits<{ action: [notificationId: string, actionId: string] }>();
const attrs = useAttrs();

const isOpen = ref(false);
const unread = computed(() => props.notifications.filter((item) => item.unread).length);

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <span v-bind="restAttrs" :class="cx('group relative inline-flex', attrs.class as string | undefined)">
    <MeiPopoverTrigger v-model:open="isOpen">
      <MeiIconButton
        :icon="RiNotificationLine"
        size="medium"
        aria-label="通知"
        :aria-expanded="isOpen"
        aria-haspopup="dialog"
      />
      <MeiPopover
        placement="bottom end"
        :offset="8"
        aria-label="通知"
        class="z-50 w-[440px] max-w-[calc(100vw-24px)] outline-none"
        dialog-class-name="gap-0 p-0 outline-none"
      >
        <MeiNotificationCenter :notifications="props.notifications" @action="(id, action) => emit('action', id, action)" />
      </MeiPopover>
    </MeiPopoverTrigger>
    <span
      v-if="unread > 0"
      aria-hidden="true"
      class="pointer-events-none absolute top-0.5 start-[18px] flex size-4 items-center justify-center rounded-full border-[1.5px] border-background-primary-default bg-red-600 group-hover:border-0 group-active:border-0"
    >
      <span class="w-4 text-center text-[10px] leading-4 font-bold text-white">{{ unread }}</span>
    </span>
  </span>
</template>
