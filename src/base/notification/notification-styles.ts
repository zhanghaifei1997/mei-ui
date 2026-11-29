import { sortCx } from '@/utils/cx';

/**
 * Ported from BoardUI `components/base/notification/notification.tsx` (MIT).
 */
export type NotificationStatus = 'neutral' | 'information' | 'success' | 'error';

export type NotificationPosition =
  | 'top-start'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-end'
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export const notificationStyles = sortCx({
  card: [
    'relative flex w-full items-start gap-3 overflow-hidden p-4 pe-11',
    'rounded-2xl border border-border-button-default',
    'bg-background-primary-default shadow-dropdown',
  ].join(' '),
  visual: 'relative flex size-10 shrink-0 items-center justify-center rounded-full',
  icon: 'size-5',
  content: 'flex min-w-0 flex-1 flex-col gap-1',
  header: 'flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5',
  title: 'text-body-medium text-text-primary',
  timestamp: 'text-body-regular text-text-tertiary',
  description: 'text-body-regular text-text-secondary',
  actions: 'mt-1.5 flex flex-wrap items-center gap-2',
  close: 'absolute top-3 end-3',
  status: {
    neutral: 'bg-background-tertiary-default text-text-secondary',
    information: 'bg-notification-information-background text-notification-information-foreground',
    success: 'bg-notification-success-background text-notification-success-foreground',
    error: 'bg-notification-error-background text-notification-error-foreground',
  },
  presence: {
    online: 'bg-lime-500',
    busy: 'bg-rose-500',
    offline: 'bg-background-quaternary-hover',
  },
});

export const VIEWPORT_POSITION = {
  'top-start': 'top-3 start-3 items-start sm:top-6 sm:start-6',
  'top-end': 'top-3 end-3 items-end sm:top-6 sm:end-6',
  'bottom-start': 'bottom-3 start-3 items-start sm:bottom-6 sm:start-6',
  'bottom-end': 'end-3 bottom-3 items-end sm:end-6 sm:bottom-6',
  'top-left': 'top-3 left-3 items-start sm:top-6 sm:left-6',
  'top-center': 'top-3 left-1/2 -translate-x-1/2 items-center sm:top-6',
  'top-right': 'top-3 right-3 items-end sm:top-6 sm:right-6',
  'bottom-left': 'bottom-3 left-3 items-start sm:bottom-6 sm:left-6',
  'bottom-center': 'bottom-3 left-1/2 -translate-x-1/2 items-center sm:bottom-6',
  'bottom-right': 'right-3 bottom-3 items-end sm:right-6 sm:bottom-6',
} as const satisfies Record<NotificationPosition, string>;

export const NOTIFICATION_DEFAULTS = {
  status: 'neutral',
  dismissible: true,
  closeLabel: '关闭通知',
  paused: false,
  dismissed: false,
} as const;
