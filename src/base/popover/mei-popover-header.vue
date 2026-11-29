<script lang="ts">
/**
 * Ported from BoardUI `components/base/popover/popover.tsx` (`PopoverHeader`, `PopoverFooter`, MIT).
 * MeiPopoverHeader's title names the popover's dialog (`aria-labelledby`);
 * MeiPopoverFooter is a trailing row of actions.
 */
export interface PopoverHeaderProps {
  title?: string;
  description?: string;
}
</script>

<script setup lang="ts">
import { computed, inject, onScopeDispose, useAttrs, useId } from 'vue';
import { cx } from '@/utils/cx';
import { PopoverTitleKey } from './popover-context';

defineOptions({ name: 'MeiPopoverHeader', inheritAttrs: false });

const props = defineProps<PopoverHeaderProps>();
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const titleId = useId();
const published = inject(PopoverTitleKey, null);
if (published) {
  published.value = titleId;
  onScopeDispose(() => {
    if (published.value === titleId) published.value = undefined;
  });
}

const classes = computed(() => cx('flex flex-col gap-0.5', attrs.class as string | undefined));
</script>

<template>
  <div v-bind="restAttrs" :class="classes">
    <h2 :id="titleId" class="text-body-medium text-text-primary"><slot>{{ props.title }}</slot></h2>
    <p v-if="props.description" class="text-body-2-regular text-text-secondary">{{ props.description }}</p>
  </div>
</template>
