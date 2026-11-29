import { shallowRef } from 'vue';
import type { IconComponent } from '@/icons/create-icon';
import type { NotificationAction, NotificationAvatar } from '@/base/notification/mei-notification.vue';
import type { NotificationStatus } from '@/base/notification/notification-styles';

/**
 * Ported from BoardUI `components/base/toast/toast.tsx` (store, MIT).
 *
 * Fire-and-forget notifications from anywhere in the app:
 *
 *   toast.success('更改已保存');
 *   toast.error('上传失败', { description: '文件超过 20MB。' });
 *   const id = toast('正在导出…', { duration: Infinity });
 *   toast.update(id, { title: '导出完成', status: 'success', duration: 4000 });
 *   toast.dismiss(id);
 *
 * Render one `<MeiToaster />` near the root of the app. The store is a module
 * level ref, so calling `toast()` needs no provider and works outside setup.
 */
export type ToastId = string | number;

export interface ToastOptions {
  /** Reuse an id to replace a toast that is still showing. */
  id?: ToastId;
  description?: string;
  status?: NotificationStatus;
  /** Custom leading icon; defaults to the status icon. */
  icon?: IconComponent;
  avatar?: NotificationAvatar;
  /** Small buttons under the message. Pressing one also dismisses the toast. */
  actions?: NotificationAction[];
  /** Milliseconds before it dismisses itself; `Infinity` keeps it until closed. Default from the Toaster (5000). */
  duration?: number;
  /** Show the close button. Default true. */
  dismissible?: boolean;
  /** Called once the toast has left the screen. */
  onDismiss?: () => void;
}

export interface ToastRecord extends ToastOptions {
  id: ToastId;
  title: string;
  dismissed: boolean;
}

/** Every toast that is showing or on its way out. Read-only; change it through `toast`. */
export const toasts = shallowRef<ToastRecord[]>([]);
/** The mounted Toasters, oldest first. Only the first one draws the stack. */
export const toasterOwners = shallowRef<string[]>([]);

let nextId = 1;

function show(title: string, options: ToastOptions = {}): ToastId {
  const id = options.id ?? nextId++;
  const record: ToastRecord = { ...options, id, title, dismissed: false };
  const existing = toasts.value.findIndex((item) => item.id === id);
  toasts.value = existing >= 0 ? toasts.value.map((item, index) => (index === existing ? record : item)) : [...toasts.value, record];
  return id;
}

/** Take a toast out of the stack once its exit animation has finished. */
export function removeToast(id: ToastId) {
  const record = toasts.value.find((item) => item.id === id);
  toasts.value = toasts.value.filter((item) => item.id !== id);
  record?.onDismiss?.();
}

/** Show a toast. Returns its id, for `toast.update` and `toast.dismiss`. */
export const toast = Object.assign(
  (title: string, options?: ToastOptions): ToastId => show(title, options),
  {
    success: (title: string, options?: Omit<ToastOptions, 'status'>): ToastId => show(title, { ...options, status: 'success' }),
    error: (title: string, options?: Omit<ToastOptions, 'status'>): ToastId => show(title, { ...options, status: 'error' }),
    info: (title: string, options?: Omit<ToastOptions, 'status'>): ToastId => show(title, { ...options, status: 'information' }),
    /** Change a toast that is showing. A new `duration` restarts its countdown. */
    update: (id: ToastId, options: ToastOptions & { title?: string }) => {
      const current = toasts.value.find((item) => item.id === id && !item.dismissed);
      if (!current) return;
      const { title = current.title, ...rest } = options;
      show(title, { ...current, ...rest, id });
    },
    /** Dismiss one toast, or every toast when called without an id. */
    dismiss: (id?: ToastId) => {
      toasts.value = toasts.value.map((item) => (id === undefined || item.id === id ? { ...item, dismissed: true } : item));
    },
  },
);
