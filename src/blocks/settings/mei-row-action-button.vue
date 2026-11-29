<script lang="ts">
/**
 * Ported from BoardUI 'components/application/settings/settings-storage.tsx' (`RowActionButton`, MIT).
 * A table row's icon action with its label in a tooltip.
 *
 *   <span @click="deleteFile(file.id)"><MeiRowActionButton :icon="RiDeleteBin6Line" label="Delete file" /></span>
 */
import type { IconComponent } from '@/icons';

export interface RowActionButtonProps {
  icon: IconComponent;
  label: string;
}
</script>

<script setup lang="ts">
import MeiIconButton from '@/base/buttons/mei-icon-button.vue';
import MeiTooltip from '@/base/tooltip/mei-tooltip.vue';
import MeiTooltipTrigger from '@/base/tooltip/mei-tooltip-trigger.vue';

defineOptions({ name: 'MeiRowActionButton' });

defineProps<RowActionButtonProps>();
</script>

<template>
  <MeiTooltipTrigger :delay="200">
    <MeiIconButton :icon="icon" size="small" :aria-label="label" />
    <MeiTooltip size="md">{{ label }}</MeiTooltip>
  </MeiTooltipTrigger>
</template>
