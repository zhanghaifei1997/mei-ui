<script lang="ts">
/**
 * Ported from BoardUI `components/base/kbd/kbd.tsx` (MIT).
 * Figma source: Board UI → dashboard 1 quick-search shortcut (node 3731:2955).
 *
 * Keyboard shortcut hint: 12/16 semibold on a fully-rounded neutral pill, in
 * semantic colours that hold in both themes.
 *
 *   <MeiKbd>⌘K</MeiKbd>
 */
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiKbd', inheritAttrs: false });

const attrs = useAttrs();

const classes = computed(() =>
  cx(
    'inline-flex items-center justify-center rounded-full bg-kbd-background px-1 py-0.5 font-sans text-caption-1-semibold tracking-normal whitespace-nowrap text-kbd-foreground',
    attrs.class as string | undefined,
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <kbd v-bind="restAttrs" :class="classes"><slot /></kbd>
</template>
