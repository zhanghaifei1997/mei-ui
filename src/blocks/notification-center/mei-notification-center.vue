<script lang="ts">
/**
 * Ported from BoardUI 'components/application/notification-center/notification-center.tsx' (MIT).
 *
 * Notification Center: the inbox panel behind a bell. A header with the unread
 * count and "全部标为已读", an 全部 / 提及 / 系统 segmented control with
 * per-tab counts, and a scrolling list of notification cards. Each card leads
 * with either an avatar or a tinted status glyph, and can carry its own
 * actions.
 *
 * The list is fed, not fetched: pass `notifications` and the panel filters
 * them by tab and tracks what has been read while it is mounted.
 *
 *   <MeiNotificationCenter :notifications="notifications" @action="onAction" />
 *   <MeiNotificationCenter v-model:tab="tab" :notifications="notifications" />
 *
 * React Aria's spellings also work: `tab` / `onTabChange` instead of
 * `v-model:tab` / `@tab-change`, and `onAction` instead of `@action`.
 */
import type { AvatarProps } from '@/base/avatar/mei-avatar.vue';
import type { ButtonProps } from '@/base/buttons/mei-button.vue';
import type { IconComponent } from '@/icons';
import {
  RiCheckboxCircleFill,
  RiErrorWarningFill,
  RiInformationFill,
  RiNotification3Fill,
  RiNotificationOffLine,
} from '@/icons/generated/index';

export type NotificationCenterTab = 'all' | 'mentions' | 'system';
export type NotificationCenterCategory = Exclude<NotificationCenterTab, 'all'> | 'activity';
export type NotificationCenterStatus = 'neutral' | 'information' | 'success' | 'error';

export type NotificationCenterAction = {
  id: string;
  label: string;
  variant?: ButtonProps['variant'];
};

export type NotificationCenterItem = {
  id: string;
  category: NotificationCenterCategory;
  group: string;
  title: string;
  description: string;
  timestamp: string;
  unread?: boolean;
  status?: NotificationCenterStatus;
  icon?: IconComponent;
  avatar?: Pick<AvatarProps, 'src' | 'alt' | 'initials' | 'color'>;
  actions?: NotificationCenterAction[];
};

export interface NotificationCenterProps {
  notifications: NotificationCenterItem[];
  defaultTab?: NotificationCenterTab;
  /** Controlled tab (`v-model`). */
  modelValue?: NotificationCenterTab;
  /** React Aria spelling of the controlled tab. */
  tab?: NotificationCenterTab;
  title?: string;
  emptyMessage?: string;
  /** Accessible name of the panel. Defaults to `title`. */
  ariaLabel?: string;
}

const STATUS_ICON: Record<NotificationCenterStatus, IconComponent> = {
  neutral: RiNotification3Fill,
  information: RiInformationFill,
  success: RiCheckboxCircleFill,
  error: RiErrorWarningFill,
};

const styles = sortCx({
  status: {
    neutral: 'bg-background-tertiary-default text-text-secondary',
    information: 'bg-notification-information-background text-notification-information-foreground',
    success: 'bg-notification-success-background text-notification-success-foreground',
    error: 'bg-notification-error-background text-notification-error-foreground',
  },
});

/** Tab id → its label on the segmented control. */
const TABS: { id: NotificationCenterTab; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'mentions', label: '提及' },
  { id: 'system', label: '系统' },
];
</script>

<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import MeiAvatar from '@/base/avatar/mei-avatar.vue';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiSegmentedControl from '@/base/segmented-control/mei-segmented-control.vue';
import MeiSegmentedControlItem from '@/base/segmented-control/mei-segmented-control-item.vue';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { useFormat } from '@/foundations/format';
import { cx, sortCx } from '@/utils/cx';

defineOptions({ name: 'MeiNotificationCenter', inheritAttrs: false });

const props = withDefaults(defineProps<NotificationCenterProps>(), {
  defaultTab: 'all',
  modelValue: undefined,
  tab: undefined,
  title: '通知',
  emptyMessage: '通知已全部处理',
  ariaLabel: undefined,
});
const emit = defineEmits<{
  'update:modelValue': [tab: NotificationCenterTab];
  'update:tab': [tab: NotificationCenterTab];
  tabChange: [tab: NotificationCenterTab];
  action: [notificationId: string, actionId: string];
}>();
const attrs = useAttrs();
const format = useFormat();

const controlledTab = computed(() => props.tab ?? props.modelValue);
// The tab lives here unless the consumer controls it
const innerTab = ref<NotificationCenterTab>(props.defaultTab);
const activeTab = computed(() => controlledTab.value ?? innerTab.value);

const setTab = (nextTab: NotificationCenterTab) => {
  if (controlledTab.value === undefined) innerTab.value = nextTab;
  emit('update:modelValue', nextTab);
  emit('update:tab', nextTab);
  emit('tabChange', nextTab);
};
const onTabKey = (key: ListKey) => setTab(key as NotificationCenterTab);

const readIds = ref<Set<string>>(new Set());

const isUnread = (item: NotificationCenterItem) => item.unread === true && !readIds.value.has(item.id);
const unreadCount = computed(() => props.notifications.filter(isUnread).length);

const tabCounts = computed(() => ({
  all: props.notifications.length,
  mentions: props.notifications.filter((item) => item.category === 'mentions').length,
  system: props.notifications.filter((item) => item.category === 'system').length,
}));

const visibleNotifications = computed(() =>
  activeTab.value === 'all' ? props.notifications : props.notifications.filter((item) => item.category === activeTab.value),
);

const markAllRead = () => {
  readIds.value = new Set(props.notifications.filter((item) => item.unread).map((item) => item.id));
};

const runAction = (item: NotificationCenterItem, action: NotificationCenterAction) => {
  readIds.value = new Set(readIds.value).add(item.id);
  emit('action', item.id, action.id);
};

const statusOf = (item: NotificationCenterItem) => item.status ?? 'neutral';

const classes = computed(() =>
  cx(
    'flex w-full max-w-[430px] flex-col overflow-hidden rounded-3xl border border-border-button-default bg-notification-center-background shadow-dropdown',
    attrs.class as string | undefined,
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <section v-bind="restAttrs" :aria-label="props.ariaLabel ?? props.title" :class="classes">
    <div class="flex flex-col gap-3 p-4 pb-1.5">
      <div class="flex items-start justify-between gap-4">
        <div class="flex min-w-0 flex-col gap-0.5">
          <h2 class="text-title-3-medium text-text-primary">{{ props.title }}</h2>
          <p class="text-body-regular text-text-secondary">
            {{ unreadCount === 0 ? '没有未读通知' : `${format.number(unreadCount)} 条未读` }}
          </p>
        </div>
        <MeiButton variant="ghost" size="small" :disabled="unreadCount === 0" @click="markAllRead">全部标为已读</MeiButton>
      </div>

      <MeiSegmentedControl :model-value="activeTab" aria-label="通知分类" class="flex w-full" @update:model-value="onTabKey">
        <MeiSegmentedControlItem v-for="tab in TABS" :key="tab.id" :id="tab.id" class="flex-1">
          <span class="inline-flex items-center gap-1.5">
            {{ tab.label }}
            <span class="inline-flex min-w-5 items-center justify-center rounded-sm bg-badge-neutral-background px-1 py-px text-caption-1-medium text-text-secondary">
              {{ tabCounts[tab.id] }}
            </span>
          </span>
        </MeiSegmentedControlItem>
      </MeiSegmentedControl>
    </div>

    <div class="bg-notification-center-background p-1.5">
      <div class="overflow-hidden rounded-2xl bg-background-secondary-default">
        <div class="max-h-[516px] overflow-y-auto overscroll-contain bg-background-secondary-default p-2">
          <div
            v-if="visibleNotifications.length === 0"
            class="flex min-h-64 flex-col items-center justify-center gap-2 rounded-2xl bg-background-primary-default px-6 text-center"
          >
            <span class="flex size-11 items-center justify-center rounded-full bg-background-secondary-default text-foreground-icon-secondary">
              <RiNotificationOffLine class="size-5" aria-hidden="true" />
            </span>
            <p class="text-body-medium text-text-primary">{{ props.emptyMessage }}</p>
            <p class="max-w-64 text-body-regular text-text-secondary">有新动态时会显示在这里。</p>
          </div>

          <div v-else class="flex flex-col gap-2">
            <article
              v-for="item in visibleNotifications"
              :key="item.id"
              class="group/item relative flex gap-3 rounded-notification-card bg-background-primary-default px-3 py-3"
            >
              <!-- Avatar when there is one, else a status glyph -->
              <MeiAvatar v-if="item.avatar" v-bind="item.avatar" size="lg" class="size-10" />
              <span v-else :class="cx('flex size-10 shrink-0 items-center justify-center rounded-full', styles.status[statusOf(item)])">
                <component :is="item.icon ?? STATUS_ICON[statusOf(item)]" class="size-5" aria-hidden="true" />
              </span>

              <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                <div class="flex min-w-0 items-start justify-between gap-3">
                  <p class="min-w-0 text-body-medium text-text-primary">{{ item.title }}</p>
                  <div class="flex shrink-0 items-center gap-2">
                    <span class="text-caption-1-medium whitespace-nowrap text-text-tertiary">{{ item.timestamp }}</span>
                    <span v-if="isUnread(item)" class="size-2 rounded-full bg-accent-500" aria-label="未读" />
                  </div>
                </div>
                <p class="text-body-regular text-text-secondary">{{ item.description }}</p>
                <div v-if="item.actions?.length" class="mt-1.5 flex flex-wrap items-center gap-2">
                  <MeiButton
                    v-for="action in item.actions"
                    :key="action.id"
                    size="small"
                    :variant="action.variant ?? 'secondary'"
                    @click="runAction(item, action)"
                  >
                    {{ action.label }}
                  </MeiButton>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
