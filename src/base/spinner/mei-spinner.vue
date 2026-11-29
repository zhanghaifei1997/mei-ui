<script lang="ts">
/**
 * Ported from BoardUI `components/base/spinner/spinner.tsx` (`Spinner`, MIT).
 * An orbiting light for work of unknown length, announced as an indeterminate
 * progress bar. With `aria-hidden` it is decoration only (use that inside a
 * button that already says it is busy).
 *
 *   <MeiSpinner />
 *   <MeiSpinner size="lg" aria-label="正在加载结果" />
 *   <MeiSpinner size="sm" aria-hidden="true" class="text-white" />
 *
 * `aria-label` / `aria-hidden` are props here because they change what is
 * rendered; write them in templates as always — Vue maps them to the camelCase
 * prop names.
 */
export interface SpinnerProps extends SpinnerGlyphProps {
  /** Accessible name. Default "加载中…". */
  ariaLabel?: string;
  /** Hide it from assistive technology when a parent already announces the wait. */
  ariaHidden?: boolean | 'true' | 'false';
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import MeiSpinnerGlyph from './mei-spinner-glyph.vue';
import type { SpinnerGlyphProps, SpinnerSize } from './mei-spinner-glyph.vue';

defineOptions({ name: 'MeiSpinner', inheritAttrs: false });

const props = withDefaults(defineProps<SpinnerProps>(), { size: 'md', track: true, ariaLabel: '加载中…', ariaHidden: false });
const attrs = useAttrs();

// `class` styles the glyph (it carries the colour); everything else lands on the progress bar
const glyphClass = computed(() => attrs.class as string | undefined);
const barAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const hidden = computed(() => props.ariaHidden === true || props.ariaHidden === 'true');
</script>

<template>
  <MeiSpinnerGlyph v-if="hidden" :size="props.size" :track="props.track" :class="glyphClass" />
  <div
    v-else
    v-bind="barAttrs"
    role="progressbar"
    aria-busy="true"
    :aria-label="props.ariaLabel"
    class="inline-flex shrink-0"
  >
    <MeiSpinnerGlyph :size="props.size" :track="props.track" :class="glyphClass" />
  </div>
</template>
