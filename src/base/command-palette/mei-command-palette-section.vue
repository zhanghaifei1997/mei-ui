<script lang="ts">
/**
 * Ported from BoardUI `components/base/command-palette/command-palette.tsx` (`CommandPaletteSection`, MIT).
 * A group of rows with an optional muted heading. The heading hides itself
 * once every row in the section is filtered out.
 *
 *   <MeiCommandPaletteSection title="Navigation">…rows…</MeiCommandPaletteSection>
 */
export interface CommandPaletteSectionProps {
  /** Muted heading above the section's rows. */
  title?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useId } from 'vue';
import { cx } from '@/utils/cx';
import { provideListSection } from '@/aria/listbox/list-section';

defineOptions({ name: 'MeiCommandPaletteSection', inheritAttrs: false });

const props = defineProps<CommandPaletteSectionProps>();
const attrs = useAttrs();
const headingId = useId();
const { allHidden } = provideListSection();

const classes = computed(() => cx('flex flex-col gap-0.5 [&:not(:first-child)]:pt-1.5', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-show="!allHidden" role="group" v-bind="restAttrs" :aria-labelledby="props.title ? headingId : undefined" :class="classes">
    <div v-if="props.title" :id="headingId" class="px-2 pt-1 pb-0.5 text-body-2-medium text-text-tertiary transition-opacity duration-200 ease-out starting:opacity-0">
      {{ props.title }}
    </div>
    <slot />
  </div>
</template>
