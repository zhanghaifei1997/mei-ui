<script lang="ts">
/**
 * Ported from BoardUI `components/base/combobox/combobox.tsx` (`ComboBoxSection`, MIT).
 * A group of rows with a muted heading. The heading hides itself once every
 * row in the section is filtered out.
 *
 *   <MeiComboboxSection title="Recent"><MeiComboboxItem … /></MeiComboboxSection>
 */
export interface ComboBoxSectionProps {
  /** Muted heading above the section's rows. */
  title?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useId } from 'vue';
import { cx } from '@/utils/cx';
import { provideListSection } from '@/aria/listbox/list-section';

defineOptions({ name: 'MeiComboboxSection', inheritAttrs: false });

const props = defineProps<ComboBoxSectionProps>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const headingId = useId();
const { allHidden } = provideListSection();

const classes = computed(() => cx('flex flex-col gap-1 [&:not(:first-child)]:pt-2', attrs.class as string | undefined));
</script>

<template>
  <div v-show="!allHidden" v-bind="restAttrs" role="group" :aria-labelledby="props.title ? headingId : undefined" :class="classes">
    <div v-if="props.title" :id="headingId" class="px-2 pt-1 pb-0.5 text-body-2-medium text-text-tertiary">{{ props.title }}</div>
    <slot />
  </div>
</template>
