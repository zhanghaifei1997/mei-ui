<script lang="ts">
/**
 * Ported from BoardUI 'components/application/data-grid/data-grid.tsx' (`GridScrollFade`, MIT).
 * A blur-and-tint veil over the top of a scrolling list that eases in with the
 * scroll offset, so rows dissolve under the edge instead of cutting sharply.
 */
export interface GridScrollFadeProps {
  scrollTop: number;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';

defineOptions({ name: 'MeiGridScrollFade' });

const props = defineProps<GridScrollFadeProps>();

const opacity = computed(() => Math.min(1, Math.max(0, props.scrollTop) / 24));
</script>

<template>
  <div aria-hidden="true" data-grid-scroll-fade class="pointer-events-none absolute inset-x-0 top-0 z-30 h-6">
    <div class="absolute inset-0 backdrop-blur-[1px] [mask-image:linear-gradient(to_bottom,black,transparent)]" :style="{ opacity }" />
    <div class="absolute inset-x-0 top-0 h-4 backdrop-blur-[4px] [mask-image:linear-gradient(to_bottom,black,transparent)]" :style="{ opacity }" />
    <div class="absolute inset-0 bg-linear-to-b from-background-primary-default to-transparent" :style="{ opacity }" />
  </div>
</template>
