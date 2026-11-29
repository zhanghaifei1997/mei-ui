<script lang="ts">
/**
 * Ported from BoardUI `components/base/modal/modal.tsx` (`AlertDialog`, MIT).
 *
 * The destructive-confirm preset of MeiModal: `role="alertdialog"`, no
 * backdrop dismissal, focus starts on Cancel, and a danger confirm button.
 *
 *   <MeiAlertDialog v-model:open="open" title="Delete project?" description="This cannot be undone."
 *                   confirm-label="Delete" :on-confirm="deleteProject" />
 *
 * Return a promise from `onConfirm` to keep the dialog open until it settles:
 * Cancel is disabled and the confirm button turns busy with a spinner and
 * `pendingLabel`. It closes on success and stays open if the promise rejects.
 */
export interface AlertDialogProps extends OverlayTriggerStateProps {
  title?: string;
  description?: string;
  /** `danger` (default) pairs a tinted warning icon with a danger confirm button. */
  variant?: 'danger' | 'default';
  /** Leading icon; `false` hides it. Defaults to a warning glyph. */
  icon?: IconComponent | false;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Runs on confirm. A promise keeps the dialog open until it settles. */
  onConfirm?: () => void | Promise<unknown>;
  onCancel?: () => void;
  /** Confirm-button label while an async `onConfirm` runs. */
  pendingLabel?: string;
  /** Disables the confirm action, e.g. until a confirmation phrase is typed. */
  isConfirmDisabled?: boolean;
  /** Close on a backdrop press. Off by default: an alert asks for an answer. */
  isDismissable?: boolean;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { OVERLAY_DEFAULTS, controlledOpen, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import type { IconComponent } from '@/icons/create-icon';
import { RiErrorWarningLine } from '@/icons/generated/index';
import MeiButton from '@/base/buttons/mei-button.vue';
import MeiSpinnerGlyph from '@/base/spinner/mei-spinner-glyph.vue';
import MeiModal from './mei-modal.vue';
import MeiModalBody from './mei-modal-body.vue';
import MeiModalFooter from './mei-modal-footer.vue';
import MeiModalHeader from './mei-modal-header.vue';

defineOptions({ name: 'MeiAlertDialog' });

const props = withDefaults(defineProps<AlertDialogProps>(), {
  ...OVERLAY_DEFAULTS,
  variant: 'danger',
  icon: undefined,
  confirmLabel: '确定',
  cancelLabel: '取消',
  isConfirmDisabled: false,
  isDismissable: false,
});
const emit = defineEmits<{ 'update:isOpen': [value: boolean]; 'update:open': [value: boolean] }>();
const slots = defineSlots<{ default?: () => unknown }>();

const pending = ref(false);
const icon = computed(() => (props.icon === false ? undefined : props.icon ?? RiErrorWarningLine));

const onOpenChange = (value: boolean) => {
  props.onOpenChange?.(value);
  emit('update:isOpen', value);
  emit('update:open', value);
};

const cancel = (close: () => void) => {
  props.onCancel?.();
  close();
};

const confirm = async (close: () => void) => {
  if (pending.value) return;
  const result = props.onConfirm?.();
  if (!result || typeof (result as Promise<unknown>).then !== 'function') {
    close();
    return;
  }
  pending.value = true;
  try {
    await result;
    close();
  } catch {
    // Stay open: the caller reports the failure.
  } finally {
    pending.value = false;
  }
};
</script>

<template>
  <MeiModal
    :is-open="controlledOpen(props)"
    :default-open="props.defaultOpen"
    size="sm"
    role="alertdialog"
    :is-dismissable="props.isDismissable && !pending"
    :is-keyboard-dismiss-disabled="pending"
    @update:open="onOpenChange"
  >
    <template #default="{ close }">
      <MeiModalHeader
        :title="props.title"
        :description="props.description"
        :icon="icon"
        :tone="props.variant === 'danger' ? 'danger' : 'default'"
        :show-close-button="false"
      />
      <MeiModalBody v-if="slots.default"><slot /></MeiModalBody>
      <MeiModalFooter>
        <MeiButton variant="secondary" :disabled="pending" @click="cancel(close)">{{ props.cancelLabel }}</MeiButton>
        <!-- Busy rather than disabled while pending: the button keeps its
             colour, so the spinner on it stays legible. -->
        <MeiButton
          :variant="props.variant === 'danger' ? 'danger' : 'primary'"
          :disabled="props.isConfirmDisabled"
          :aria-busy="pending || undefined"
          :leading-icon="pending ? MeiSpinnerGlyph : undefined"
          @click="confirm(close)"
        >
          {{ pending && props.pendingLabel ? props.pendingLabel : props.confirmLabel }}
        </MeiButton>
      </MeiModalFooter>
    </template>
  </MeiModal>
</template>
