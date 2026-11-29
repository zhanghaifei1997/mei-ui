<script lang="ts">
/**
 * The container a MeiUI dialog's content is laid out in — the full-screen
 * overlay the panel and its backdrop live inside — for a modal and a
 * non-modal dialog alike. Classes, style, `dir` and the island's data
 * attributes pass through to it.
 *
 * Reka's `DialogOverlay` exists only for a modal dialog: it renders nothing
 * unless the root is modal, locks body scroll while present and sets the
 * `pointer-events` of the page. A non-modal dialog dismisses itself — its
 * content is a `DismissableLayer` that closes on a press outside it, which a
 * press on the backdrop is — so for one the same container is a plain element
 * that `Presence` keeps mounted through the exit transition, as Reka's overlay
 * keeps itself.
 *
 * Internal: use MeiModal / MeiDrawer / MeiCommandPalette.
 */
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { DialogOverlay, injectDialogRootContext, Presence } from 'reka-ui';

defineOptions({ name: 'MeiDialogOverlay', inheritAttrs: false });

const root = injectDialogRootContext(null);
if (!root) throw new Error('MeiDialogOverlay must be inside a DialogRoot (use MeiModal / MeiDrawer)');

const isModal = computed(() => root.modal.value);
const open = computed(() => root.open.value);
</script>

<template>
  <DialogOverlay v-if="isModal" v-bind="$attrs">
    <slot />
  </DialogOverlay>
  <Presence v-else v-slot="{ present }" :present="open">
    <div v-show="present" v-bind="$attrs" :style="{ pointerEvents: 'auto' }" :data-state="open ? 'open' : 'closed'">
      <slot />
    </div>
  </Presence>
</template>
