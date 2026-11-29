<script lang="ts">
/**
 * Ported from BoardUI `components/base/skeleton/skeleton.tsx` (`SkeletonText`, MIT).
 * A stack of text-line placeholders.
 *
 *   <MeiSkeletonText :lines="3" />
 *   <MeiSkeletonText :lines="2" line-class-name="h-4" />
 */
export interface SkeletonTextProps {
  /** Number of lines. Default 3; the last one runs 60% wide. */
  lines?: number;
  /** Line height, matched to the text it stands in for. Default `h-3.5` (Body 1). */
  lineClassName?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import MeiSkeleton from './mei-skeleton.vue';

defineOptions({ name: 'MeiSkeletonText', inheritAttrs: false });

const props = withDefaults(defineProps<SkeletonTextProps>(), { lines: 3, lineClassName: 'h-3.5' });
const attrs = useAttrs();

const classes = computed(() => cx('flex w-full flex-col gap-2.5', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const lineClasses = (index: number) =>
  cx(props.lineClassName, index === props.lines - 1 && props.lines > 1 ? 'w-3/5' : 'w-full');
</script>

<template>
  <span aria-hidden="true" :class="classes" v-bind="restAttrs">
    <MeiSkeleton v-for="index in lines" :key="index" shape="text" :class="lineClasses(index - 1)" />
  </span>
</template>
