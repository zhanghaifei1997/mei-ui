<script lang="ts">
/**
 * Ported from BoardUI `components/base/buttons/close-button.tsx` (MIT).
 *
 * Compact circular dismiss control — the "X" used to close announcements,
 * toasts, modals, and drawers. Companion to MeiIconButton, but ships its own
 * glyph (rather than taking an `icon` prop) so every consumer gets an
 * identical X with a stroke that's a true CSS pixel value per size, not a
 * scaled approximation.
 *
 * The glyph is a hand-drawn SVG per size (not a shared icon scaled up/down)
 * because scaling a single glyph across sizes scales its stroke too — a 2px
 * line at 20px becomes ~3.2px at 32px. Each size renders its own X in a
 * viewBox equal to its own pixel dimensions, so `strokeWidth` is always a
 * literal CSS pixel value.
 *
 *   2xs = 16 container, 6.8px glyph, 1.6px stroke   (compact floating surfaces)
 *   xs  = 20 container, 10.8px glyph, 2px stroke     (Announcement dismiss corner)
 *   sm  = 24 container, 12.6px glyph, 2px stroke
 *   md  = 32 container, 16.2px glyph, 2.5px stroke   (modal header close)
 *
 *   <MeiCloseButton size="sm" aria-label="Close" />
 */
export type CloseButtonSize = '2xs' | 'xs' | 'sm' | 'md';
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';

defineOptions({ name: 'MeiCloseButton', inheritAttrs: false });

const props = withDefaults(defineProps<{ size?: CloseButtonSize }>(), { size: 'xs' });
const attrs = useAttrs();

const GLYPH_SIZE: Record<CloseButtonSize, number> = { '2xs': 6.8, xs: 10.8, sm: 12.6, md: 16.2 };
const STROKE_WIDTH: Record<CloseButtonSize, number> = { '2xs': 1.6, xs: 2, sm: 2, md: 2.5 };
// Figma's 8px bars rotate inside a 6.8px square, leaving ~0.57px at each
// corner once projected onto the diagonal.
const GLYPH_INSET: Record<CloseButtonSize, number> = { '2xs': 0.57, xs: 2, sm: 2, md: 2 };

const styles = sortCx({
  base: [
    'inline-flex shrink-0 items-center justify-center rounded-full',
    'bg-background-tertiary-default text-foreground-icon-secondary',
    'select-none cursor-pointer',
    'transition-colors duration-150 ease',
    'hover:text-text-primary',
    'outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus-ring',
  ].join(' '),
  container: {
    '2xs': 'size-4',
    xs: 'size-5',
    sm: 'size-6',
    md: 'size-8',
  },
});

const glyph = computed(() => GLYPH_SIZE[props.size]);
const strokeWidth = computed(() => STROKE_WIDTH[props.size]);
const inset = computed(() => GLYPH_INSET[props.size]);

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const classes = computed(() => cx(styles.base, styles.container[props.size], attrs.class as string | undefined));
</script>

<template>
  <button v-bind="{ type: 'button', ...restAttrs }" :class="classes">
    <svg :width="glyph" :height="glyph" :viewBox="`0 0 ${glyph} ${glyph}`" fill="none" aria-hidden="true">
      <path
        :d="`M${inset} ${inset}L${glyph - inset} ${glyph - inset}`"
        stroke="currentColor"
        :stroke-width="strokeWidth"
        stroke-linecap="round"
      />
      <path
        :d="`M${glyph - inset} ${inset}L${inset} ${glyph - inset}`"
        stroke="currentColor"
        :stroke-width="strokeWidth"
        stroke-linecap="round"
      />
    </svg>
  </button>
</template>
