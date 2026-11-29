export { default as MeiChip } from './mei-chip.vue';
export type { ChipProps } from './mei-chip.vue';
export { default as MeiCounter } from './mei-counter.vue';
export type { CounterColor, CounterProps } from './mei-counter.vue';
// Badge was renamed to Counter upstream; the old name keeps working (as it does there)
export { default as MeiBadge } from './mei-counter.vue';
export type { CounterColor as BadgeColor, CounterProps as BadgeProps } from './mei-counter.vue';
export { default as MeiStatusDot } from './mei-status-dot.vue';
export type { StatusDotColor, StatusDotProps } from './mei-status-dot.vue';
export { default as MeiKbd } from './mei-kbd.vue';
export { CHIP_COLORS, chipStyles } from './badge-styles';
export type { ChipColor, ChipVariant } from './badge-styles';
