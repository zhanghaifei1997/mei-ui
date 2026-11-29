<script lang="ts">
/**
 * Ported from BoardUI 'components/application/dashboard/stat-cards.tsx' (`StatHint`, MIT).
 * Bare info glyph with a tooltip — the footer card's trailing control.
 * Opens on hover and focus as tooltips do, and on click as well, since a
 * glyph this small reads as a button and gets tapped.
 */
export interface StatHintProps {
  /** Card label; the button is announced as "关于「{label}」". */
  label: string;
  hint: string;
}
</script>

<script setup lang="ts">
import { ref } from 'vue';
import MeiTooltip from '@/base/tooltip/mei-tooltip.vue';
import MeiTooltipTrigger from '@/base/tooltip/mei-tooltip-trigger.vue';
import { RiInformationFill } from '@/icons/generated/index';

defineOptions({ name: 'MeiStatHint' });

defineProps<StatHintProps>();
const open = ref(false);
</script>

<template>
  <MeiTooltipTrigger :delay="200" v-model:is-open="open">
    <button
      type="button"
      :aria-label="`关于「${label}」`"
      class="flex shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-icon-secondary outline-none transition-colors duration-150 ease hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
      @click="open = !open"
    >
      <RiInformationFill class="size-5" aria-hidden="true" />
    </button>
    <MeiTooltip size="md">{{ hint }}</MeiTooltip>
  </MeiTooltipTrigger>
</template>
