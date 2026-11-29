<script lang="ts">
/**
 * Ported from BoardUI `components/base/toast/toast.tsx` (`Toaster`, MIT).
 *
 * Toast — fire-and-forget notifications from anywhere in the app:
 *
 *   toast.success("更改已保存");
 *   toast.error("上传失败", { description: "文件超过 20MB。" });
 *   const id = toast("正在导出…", { duration: Infinity });
 *   toast.update(id, { title: "导出完成", status: "success", duration: 4000 });
 *   toast.dismiss(id);
 *
 * Render one `<MeiToaster />` near the root of the app. It draws each toast as
 * a MeiNotification inside a MeiNotificationViewport, so toasts share the card,
 * status icons, countdown bar, enter and exit motion, and the spring that
 * closes the stack's gaps. Extra Toasters render nothing, so a second one in a
 * nested layout never doubles every toast.
 *
 * The region is a polite live region (errors are announced as alerts). Every
 * countdown pauses while the pointer or keyboard focus is inside the stack, so
 * nobody loses a toast while reading it or reaching for its action.
 */
export interface ToasterProps {
  /** Edge or corner the stack is anchored to. Default `bottom-end`. */
  position?: NotificationPosition;
  /** How many toasts show at once; older ones leave as new ones arrive. Default 3. */
  limit?: number;
  /** Default countdown in milliseconds. Default 5000. */
  duration?: number;
  /** Accessible name of the region. Default "通知". */
  ariaLabel?: string;
  /** Accessible name of each toast's close button. */
  closeLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch } from 'vue';
import { cx } from '@/utils/cx';
import MeiNotification from '@/base/notification/mei-notification.vue';
import MeiNotificationViewport from '@/base/notification/mei-notification-viewport.vue';
import type { NotificationPosition } from '@/base/notification/notification-styles';
import { removeToast, toast, toasts, toasterOwners } from './toast-store';

defineOptions({ name: 'MeiToaster', inheritAttrs: false });

const props = withDefaults(defineProps<ToasterProps>(), {
  position: 'bottom-end',
  limit: 3,
  duration: 5000,
  ariaLabel: '通知',
});
const attrs = useAttrs();

// Only the first mounted Toaster draws the stack; the rest stand by and take
// over if it unmounts.
const ownerId = useId();
onMounted(() => {
  toasterOwners.value = [...toasterOwners.value, ownerId];
});
onBeforeUnmount(() => {
  toasterOwners.value = toasterOwners.value.filter((owner) => owner !== ownerId);
});
const isOwner = computed(() => toasterOwners.value[0] === ownerId);

const hovered = ref(false);
const focused = ref(false);

// Past the limit, the oldest toasts play their exit and make room.
watch(
  () => [toasts.value, props.limit, isOwner.value] as const,
  () => {
    if (!isOwner.value) return;
    const active = toasts.value.filter((item) => !item.dismissed);
    if (active.length > props.limit) {
      const overflow = new Set(active.slice(0, active.length - props.limit).map((item) => item.id));
      toasts.value = toasts.value.map((item) => (overflow.has(item.id) ? { ...item, dismissed: true } : item));
    }
  },
  { flush: 'post' },
);

// A toast removed from under the pointer or focus fires no leave or blur, so
// an emptied stack resets both, or the next toast would start paused.
watch(
  () => toasts.value.length === 0,
  (empty) => {
    if (empty) {
      hovered.value = false;
      focused.value = false;
    }
  },
);

const timeoutFor = (item: (typeof toasts.value)[number]) => item.duration ?? props.duration;
const actionsFor = (item: (typeof toasts.value)[number]) =>
  item.actions?.map((action) => ({
    ...action,
    onClick: () => {
      action.onClick?.();
      toast.dismiss(item.id);
    },
  }));

const classes = computed(() => cx('z-(--z-index-toast)', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <MeiNotificationViewport
    v-if="isOwner"
    v-bind="restAttrs"
    :position="props.position as NotificationPosition"
    :aria-label="props.ariaLabel"
    role="region"
    aria-live="polite"
    aria-relevant="additions text"
    :class="classes"
    @pointerenter="hovered = true"
    @pointerleave="hovered = false"
    @focus="focused = true"
    @blur="(event: FocusEvent) => {
      if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) focused = false;
    }"
  >
    <!-- A toast replaced under the same id remounts, so its countdown restarts. -->
    <MeiNotification
      v-for="item in toasts"
      :key="`${item.id}:${timeoutFor(item)}`"
      :title="item.title"
      :description="item.description"
      :status="item.status"
      :icon="item.icon"
      :avatar="item.avatar"
      :dismissible="item.dismissible ?? true"
      :close-label="props.closeLabel"
      :actions="actionsFor(item)"
      :auto-dismiss-duration="Number.isFinite(timeoutFor(item)) && timeoutFor(item) > 0 ? timeoutFor(item) : undefined"
      :paused="hovered || focused"
      :dismissed="item.dismissed"
      :intro-delay="0"
      @dismiss="removeToast(item.id)"
    />
  </MeiNotificationViewport>
</template>
