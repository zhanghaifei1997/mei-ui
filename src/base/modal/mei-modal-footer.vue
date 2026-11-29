<script lang="ts">
/** Ported from BoardUI `components/base/modal/modal.tsx` (`ModalFooter`, MIT):
 *  the row of actions at the bottom of a MeiModal / MeiDrawer. */
export interface ModalFooterProps {
  className?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiModalFooter' });

const props = defineProps<ModalFooterProps>();

// Stacked full-width on phones (primary action on top), a trailing row from
// sm up. 8px extra over the dialog's gap-2 sets the actions 16px from the
// content, the panel's own inset.
const classes = computed(() =>
  cx('mt-2 flex shrink-0 flex-col-reverse gap-2 px-4 sm:flex-row sm:items-center sm:justify-end', props.className),
);
</script>

<template>
  <div :class="classes"><slot /></div>
</template>
