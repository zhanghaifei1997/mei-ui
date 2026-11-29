<script lang="ts">
/**
 * Ported from BoardUI `components/base/radio/radio.tsx` (`RadioDot`, MIT).
 * Figma source: Board UI → radio_default_sm / radio_selected_sm (node 4035:6925).
 *
 * The bare radio glyph — presentation only, no interaction or semantics.
 * Use it inside menu rows that manage selection themselves (a nested
 * focusable radio would be invalid), e.g. Dropdown items acting as a radio
 * group.
 *
 * Two sizes: md 16×16 dot with a 6px inner; sm 14×14 with a 5px inner.
 * Select/deselect animates: the default bordered surface and the selected
 * gradient cross-fade over 200ms, while the white inner dot scales in.
 *
 *   <MeiRadioDot :selected="model === name" />
 */
export interface RadioDotProps {
  selected?: boolean;
  size?: RadioSize;
  /** Draws the keyboard focus ring around the glyph. */
  focusVisible?: boolean;
}

export type RadioSize = 'sm' | 'md';
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiRadioDot', inheritAttrs: false });

const props = withDefaults(defineProps<RadioDotProps>(), { selected: false, size: 'sm', focusVisible: false });
const attrs = useAttrs();

const dotStyles = {
  sm: {
    dot: 'size-3.5',
    inner: 'size-[5px]',
    selected:
      'bg-gradient-to-b from-accent-500 to-accent-600 shadow-[inset_0px_0px_0px_0.875px_var(--color-accent-500),inset_0px_1.75px_0px_0px_rgba(255,255,255,0.25)]',
    border: 'border-[0.875px]',
    gap: 'gap-2',
    label: 'text-body-2-medium',
  },
  md: {
    dot: 'size-4',
    inner: 'size-1.5',
    selected:
      'bg-gradient-to-b from-accent-500 to-accent-600 shadow-[inset_0px_0px_0px_1px_var(--color-accent-500),inset_0px_2px_0px_0px_rgba(255,255,255,0.25)]',
    border: 'border',
    gap: 'gap-2',
    label: 'text-body-medium',
  },
} as const;

const s = computed(() => dotStyles[props.size]);

const rootClasses = computed(() =>
  cx(
    'relative flex shrink-0 items-center justify-center rounded-full',
    s.value.dot,
    props.focusVisible && 'ring-2 ring-border-focus-ring ring-offset-2',
    attrs.class as string | undefined,
  ),
);

const surfaceClasses = computed(() =>
  cx(
    'absolute inset-0 rounded-full border-border-checkbox-default bg-background-primary-default shadow-xs',
    'transition-opacity duration-200 ease',
    s.value.border,
    props.selected && 'opacity-0',
  ),
);

const selectedClasses = computed(() => cx('absolute inset-0 rounded-full', 'transition-opacity duration-200 ease', s.value.selected, !props.selected && 'opacity-0'));

// Inner dot: absolutely centered (flex centering of fractional sizes can land
// on subpixels) and no drop shadow — a downward shadow makes the dot read as
// sitting below center.
const innerClasses = computed(() =>
  cx(
    'absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-control-indicator-background',
    'transition-[scale,opacity] duration-200 ease',
    s.value.inner,
    props.selected ? 'scale-100 opacity-100' : 'scale-0 opacity-0',
  ),
);
</script>

<template>
  <span aria-hidden="true" :class="rootClasses">
    <span :class="surfaceClasses" />
    <span :class="selectedClasses" />
    <span :class="innerClasses" />
  </span>
</template>
