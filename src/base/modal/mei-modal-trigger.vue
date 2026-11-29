<script lang="ts">
/**
 * Ported from BoardUI `components/base/modal/modal.tsx` (`ModalTrigger`, MIT).
 *
 * The trigger, then the MeiModal (or MeiAlertDialog). The trigger can be any
 * BoardUI button: it is the first child of the default slot and receives the
 * press handling, `aria-expanded` and `aria-controls`.
 *
 *   <MeiModalTrigger>
 *     <MeiButton>邀请成员</MeiButton>
 *     <MeiModal>…</MeiModal>
 *   </MeiModalTrigger>
 *
 * The trigger owns the dialog's root, so `modal` is set here rather than on
 * the MeiModal inside it.
 */
export interface ModalTriggerProps extends OverlayTriggerStateProps {
  /**
   * Whether the dialog that opens is modal (default true). The MeiModal /
   * MeiDrawer inside may set its own `modal` instead; this one wins when both do.
   */
  modal?: boolean;
}
</script>

<script setup lang="ts">
import { computed, provide, ref, useSlots } from 'vue';
import { DialogRoot, DialogTrigger } from 'reka-ui';
import { OVERLAY_DEFAULTS, type OverlayTriggerStateProps } from '@/aria/overlay-state';
import { splitTriggerSlot } from '@/aria/trigger-slot';
import { ModalTriggerKey, useDialogOpen } from './modal-context';

defineOptions({ name: 'MeiModalTrigger', inheritAttrs: false });

const props = withDefaults(defineProps<ModalTriggerProps>(), { ...OVERLAY_DEFAULTS, modal: undefined });
const emit = defineEmits<{ 'update:isOpen': [value: boolean]; 'update:open': [value: boolean] }>();
const slots = useSlots();

const onUpdate = (value: boolean) => {
  props.onOpenChange?.(value);
  emit('update:isOpen', value);
  emit('update:open', value);
};

// The state lives here, not in Reka's root, so the trigger's own `close()` can reach it (see useDialogOpen)
const { open, setRootOpen } = useDialogOpen(props, onUpdate);
// The MeiModal / MeiDrawer inside reports its `modal` here: it is this trigger's DialogRoot, not its own
const overlayModal = ref<boolean | undefined>(undefined);
provide(ModalTriggerKey, { close: () => setRootOpen(false), modal: overlayModal });
const modal = computed(() => props.modal ?? overlayModal.value ?? true);

const parts = computed(() => splitTriggerSlot(slots.default?.() ?? []));
</script>

<template>
  <DialogRoot :open="open" :modal="modal" @update:open="setRootOpen">
    <DialogTrigger v-if="parts.trigger" as-child><component :is="parts.trigger" /></DialogTrigger>
    <template v-for="(node, index) in parts.rest" :key="node.key ?? index">
      <component :is="node" />
    </template>
  </DialogRoot>
</template>
