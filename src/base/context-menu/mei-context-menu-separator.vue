<script lang="ts">
/** Ported from BoardUI `components/base/context-menu/context-menu.tsx` (`ContextMenuSeparator`, MIT):
 *  a full-width rule between groups of rows. */
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { ContextMenuSeparator } from 'reka-ui';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiContextMenuSeparator', inheritAttrs: false });

const attrs = useAttrs();
const classes = computed(() => cx('-mx-1 my-0.5 h-px shrink-0 bg-border-button-default', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <ContextMenuSeparator v-bind="restAttrs" :class="classes" />
</template>
