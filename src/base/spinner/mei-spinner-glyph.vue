<script lang="ts">
/**
 * Ported from BoardUI `components/base/spinner/spinner.tsx` (MIT).
 *
 * Spinner — an orbiting light for work of unknown length.
 *
 *   <MeiSpinner />                                  // 20px, accent
 *   <MeiSpinner size="sm" class="text-white" />     // inside a primary button
 *
 * The light is drawn the way Composer Loader draws its band: the same arc
 * at three scales, a crisp line with a rounded head, a tight glow and a wide
 * bloom, each on its own blur. The soft layers carry shorter arcs and turn a
 * few degrees behind, so the sharp head always leads and the glow gathers
 * just behind it like the tail of a comet. A faint track completes the
 * circle. Everything is drawn in `currentColor`, so a text colour sets it.
 *
 * MeiSpinner is announced as an indeterminate progress bar labelled "加载中…"
 * (override with `aria-label`). Pass `aria-hidden` where the surrounding
 * control already says it is busy, e.g. a pending button. Reduced motion
 * slows the orbit rather than stopping it: the motion is the message.
 */
export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface SpinnerGlyphProps {
  /** 12, 16, 20 (default), 24, or 32px. */
  size?: SpinnerSize;
  /** Draw the faint full circle under the light. Default true. */
  track?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, type CSSProperties } from 'vue';
import { cx } from '@/utils/cx';
import MeiSpinnerArc from './mei-spinner-arc.vue';

defineOptions({ name: 'MeiSpinnerGlyph', inheritAttrs: false });

/** Box size and line width in px. */
const SIZES: Record<SpinnerSize, { box: number; line: number }> = {
  xs: { box: 12, line: 1.5 },
  sm: { box: 16, line: 2 },
  md: { box: 20, line: 2 },
  lg: { box: 24, line: 2.5 },
  xl: { box: 32, line: 3 },
};

const props = withDefaults(defineProps<SpinnerGlyphProps>(), { size: 'md', track: true });
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const box = computed(() => SIZES[props.size].box);
const line = computed(() => SIZES[props.size].line);
const classes = computed(() => cx('relative inline-flex shrink-0 text-accent-500', attrs.class as string | undefined));
const boxStyle = computed<CSSProperties>(() => ({ width: `${box.value}px`, height: `${box.value}px` }) as CSSProperties);
const headStyle = computed(() => ({ width: `${line.value}px`, height: `${line.value}px`, translate: '-50% 0' }));
</script>

<template>
  <span v-bind="restAttrs" aria-hidden="true" :class="classes" :style="boxStyle">
    <span v-if="props.track" class="absolute inset-0 rounded-full border-current opacity-15" :style="{ borderWidth: `${line}px` }" />
    <span class="absolute inset-0 animate-spin [animation-duration:900ms] motion-reduce:[animation-duration:2400ms]">
      <MeiSpinnerArc :box="box" :line="line" :width="line * 4" :blur="line * 1.6" :opacity="0.32" :arc="110" :lag="22" />
      <MeiSpinnerArc :box="box" :line="line" :width="line * 2" :blur="line * 0.6" :opacity="0.6" :arc="200" :lag="9" />
      <MeiSpinnerArc :box="box" :line="line" :width="line" :blur="0" :opacity="1" :arc="290" :lag="0" />
      <!-- The crisp line's rounded head, at the arc's leading end. -->
      <span class="absolute left-1/2 top-0 rounded-full bg-current" :style="headStyle" />
    </span>
  </span>
</template>
