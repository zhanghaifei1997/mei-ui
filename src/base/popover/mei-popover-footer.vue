<script lang="ts">
/**
 * Ported from BoardUI `components/base/popover/popover.tsx` (`PopoverFooter`, MIT).
 * A trailing row of actions inside a MeiPopover.
 *
 *   <MeiPopoverFooter><MeiButton variant="secondary">Cancel</MeiButton><MeiButton>Send</MeiButton></MeiPopoverFooter>
 */
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiPopoverFooter' });

const attrs = useAttrs();
const classes = computed(() => cx('flex items-center justify-end gap-2', attrs.class as string | undefined));
</script>

<template>
  <div :class="classes"><slot /></div>
</template>
