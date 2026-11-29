<script lang="ts">
/**
 * Ported from BoardUI `components/base/switch/switch.tsx` (MIT).
 * Figma source: Board UI → "Toogles" (node 3856:3807).
 *
 * Two shapes × three sizes, plus off / on:
 *   shape   pill        (Figma "fully rounded") — track & thumb rounded-full
 *           rectangle   (Figma "rectangle")     — track radius/md-scale, thumb radius/xs-scale
 *   size    sm 28×16 · md 42×24 · lg 56×32   (track w×h; thumb = h − 2·pad)
 *
 * Anatomy (all values 1:1 with Figma):
 *   track   off → bg background/tertiary/default; on → Button/Primary
 *           gradient + an inset ring + top highlight that scales with size.
 *   thumb   theme-stable white gradient + contact shadow, slides between states.
 *   chip    small embossed inset in the thumb centre.
 *
 * The track visual lives in MeiSwitchTrack so MeiSwitch and MeiSwitchCard
 * share it (as Checkbox / CheckboxCard share the glyph).
 */
export type SwitchSize = 'sm' | 'md' | 'lg';
export type SwitchShape = 'pill' | 'rectangle';

export interface SwitchVisualState {
  isSelected: boolean;
  isDisabled: boolean;
  isFocusVisible: boolean;
}

export const switchSizes = {
  sm: {
    track: 'h-4 w-7',
    trackRadius: { pill: 'rounded-full', rectangle: 'rounded-[3px]' },
    onShadow: 'shadow-[inset_0_1px_0_0_rgb(255_255_255/0.25),inset_0_0_0_0.5px_var(--color-accent-500)]',
    thumb: 'size-3',
    thumbRadius: { pill: 'rounded-full', rectangle: 'rounded-[1px]' },
    offset: 'start-0.5 top-0.5',
    travel: 'translate-x-3 rtl:-translate-x-3',
    chip: 'size-[5px] border-[0.25px] shadow-[0_2px_2px_0_rgb(0_0_0/0.03)]',
    chipRadius: { pill: 'rounded-full', rectangle: 'rounded-[0.5px]' },
  },
  md: {
    track: 'h-6 w-[42px]',
    trackRadius: { pill: 'rounded-full', rectangle: 'rounded-[4.5px]' },
    onShadow: 'shadow-[inset_0_1.5px_0_0_rgb(255_255_255/0.25),inset_0_0_0_0.75px_var(--color-accent-500)]',
    thumb: 'size-[18px]',
    thumbRadius: { pill: 'rounded-full', rectangle: 'rounded-[1.5px]' },
    offset: 'start-[3px] top-[3px]',
    travel: 'translate-x-[18px] rtl:-translate-x-[18px]',
    chip: 'size-[7.5px] border-[0.375px] shadow-[0_3px_3px_0_rgb(0_0_0/0.03)]',
    chipRadius: { pill: 'rounded-full', rectangle: 'rounded-[0.75px]' },
  },
  lg: {
    track: 'h-8 w-14',
    trackRadius: { pill: 'rounded-full', rectangle: 'rounded-md' },
    onShadow: 'shadow-checkbox-selected',
    thumb: 'size-6',
    thumbRadius: { pill: 'rounded-full', rectangle: 'rounded-xs' },
    offset: 'start-1 top-1',
    travel: 'translate-x-6 rtl:-translate-x-6',
    chip: 'size-[10px] border-[0.5px] shadow-[0_4px_4px_0_rgb(0_0_0/0.03)]',
    chipRadius: { pill: 'rounded-full', rectangle: 'rounded-[1px]' },
  },
} as const;

export interface SwitchTrackProps {
  state: SwitchVisualState;
  size?: SwitchSize;
  shape?: SwitchShape;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiSwitchTrack' });

const props = withDefaults(defineProps<SwitchTrackProps>(), { size: 'md', shape: 'pill' });

const s = computed(() => switchSizes[props.size]);

const trackClasses = computed(() =>
  cx(
    'relative shrink-0 transition-colors duration-200 ease',
    s.value.track,
    s.value.trackRadius[props.shape],
    props.state.isSelected ? cx('bg-linear-to-b from-accent-500 to-accent-600', s.value.onShadow) : 'bg-background-tertiary-default',
    props.state.isDisabled && 'opacity-50',
    props.state.isFocusVisible && 'ring-2 ring-border-focus-ring ring-offset-2',
  ),
);

const thumbClasses = computed(() =>
  cx(
    'absolute flex items-center justify-center',
    'bg-linear-to-b from-control-indicator-background from-[43.837%] to-control-indicator-background-subtle',
    'shadow-[0_3px_3px_0_rgb(0_0_0/0.03),0_0.75px_0_0_rgb(0_0_0/0.05)]',
    'transition-transform duration-200 ease',
    s.value.thumb,
    s.value.thumbRadius[props.shape],
    s.value.offset,
    props.state.isSelected && s.value.travel,
  ),
);

// Embossed inner chip. Gradient runs bottom→top (`to-t`) — equivalent to the
// Figma layer's vertical flip — but WITHOUT a transform, so the chip stays
// pixel-snapped/centred and its drop shadow points down instead of up.
const chipClasses = computed(() =>
  cx(
    'border-solid bg-linear-to-t from-[43.837%]',
    s.value.chip,
    s.value.chipRadius[props.shape],
    props.state.isSelected
      ? 'border-accent-600 from-switch-on-chip-start to-switch-on-chip-end'
      : 'border-border-button-default/50 from-switch-off-chip-start to-switch-off-chip-end',
  ),
);
</script>

<template>
  <span aria-hidden="true" :class="trackClasses">
    <span :class="thumbClasses">
      <span :class="chipClasses" />
    </span>
  </span>
</template>
