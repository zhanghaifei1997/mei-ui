<script lang="ts">
/**
 * Ported from BoardUI `components/base/modal/modal.tsx` (`ModalBody`, `ModalFooter`, MIT).
 *
 * MeiModalBody is the content between the header and the footer. It scrolls on
 * its own when the panel reaches the viewport's height, with the header and
 * footer held in place and a progressive blur softening the top edge once
 * scrolled. With no footer after it, the body is the last thing in the panel
 * and the panel's 16px bottom padding moves inside the scroller, so a long
 * list scrolls right to the panel's edge.
 */
export interface ModalBodyProps {
  /** Classes on the scrolling region (it carries px-4 by default). */
  className?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { cx } from '@/utils/cx';
import MeiScrollFade from '@/foundations/scroll-fade/mei-scroll-fade.vue';
import { useScrollFade } from '@/foundations/scroll-fade/use-scroll-fade';

defineOptions({ name: 'MeiModalBody' });

const props = defineProps<ModalBodyProps>();
const fade = useScrollFade();

const classes = computed(() =>
  cx('min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-1 text-body-regular text-text-secondary group-last/body:pb-4', props.className),
);
</script>

<template>
  <!-- flex-1 fills a full-height panel (Drawer) and is inert in an auto-height one:
       a 0% basis against an indefinite height acts as auto. -->
  <div class="group/body relative flex min-h-0 flex-1 flex-col last:-mb-4">
    <div :class="classes" @scroll="fade.onScroll"><slot /></div>
    <MeiScrollFade :progress="fade.progress.value" surface-class-name="from-background-full" />
  </div>
</template>
