<script lang="ts">
/**
 * Ported from BoardUI `components/base/context-menu/context-menu.tsx` (`ContextMenuSection`,
 * `ContextMenuSeparator`, MIT). A group of rows with an optional muted heading,
 * and the full-width rule between groups.
 *
 *   <MeiContextMenuSection title="View">…rows…</MeiContextMenuSection>
 *   <MeiContextMenuSeparator />
 */
export interface ContextMenuSectionProps {
  /** Muted heading above the section's rows. */
  title?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { ContextMenuGroup, ContextMenuLabel } from 'reka-ui';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiContextMenuSection', inheritAttrs: false });

const props = defineProps<ContextMenuSectionProps>();
const attrs = useAttrs();

const classes = computed(() => cx('flex flex-col gap-1', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <ContextMenuGroup v-bind="restAttrs" :class="classes">
    <ContextMenuLabel v-if="props.title" class="px-2 pt-1 pb-0.5 text-body-2-medium text-text-tertiary">{{ props.title }}</ContextMenuLabel>
    <slot />
  </ContextMenuGroup>
</template>
