<script lang="ts">
/**
 * Ported from BoardUI `components/base/tabs/pill-tab.tsx` (`PillTab`, MIT).
 * One pill of a MeiPillTabList: a plain button whose selection the parent owns.
 *
 *   pill      px 8, py 5, gap 4
 *   blue      fully rounded (40px); selected bg is the semantic blue pill
 *             surface, icon + label color/blue/500 (the AI chat panel switcher)
 *   gray      radius/2lg (10px); selected bg background/tertiary, label
 *             text/primary (quieter — scope/filter rows like the settings
 *             Tools page)
 *   idle      label text/secondary, icon foreground/icon/secondary,
 *             background/primary/hover on hover (both styles)
 *   icon      optional 20px leading glyph
 */
export interface PillTabProps {
  variant?: PillTabVariant;
  icon?: IconComponent;
  isSelected: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import type { IconComponent } from '@/icons/create-icon';
import { pillTabStyles, type PillTabVariant } from './pill-tab-styles';

defineOptions({ name: 'MeiPillTab', inheritAttrs: false });

const props = withDefaults(defineProps<PillTabProps>(), { variant: 'blue' });
const emit = defineEmits<{ select: [] }>();
const attrs = useAttrs();

const classes = computed(() =>
  cx(
    'group relative z-10 flex shrink-0 cursor-pointer items-center gap-1 px-2 py-[5px]',
    pillTabStyles.radius[props.variant],
    'outline-none transition-colors duration-150 ease',
    'focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    attrs.class as string | undefined,
  ),
);
const hoverClasses = computed(() =>
  cx(
    'pointer-events-none absolute inset-0 opacity-0',
    'transition-opacity duration-200 ease-out',
    pillTabStyles.radius[props.variant],
    pillTabStyles.hover[props.variant],
    !props.isSelected && 'group-hover:opacity-100',
  ),
);
const iconClasses = computed(() =>
  cx('relative z-10 size-5 shrink-0', props.isSelected ? pillTabStyles.selectedIcon[props.variant] : 'text-foreground-icon-secondary'),
);
const labelClasses = computed(() =>
  cx('relative z-10 text-body-medium whitespace-nowrap', props.isSelected ? pillTabStyles.selectedLabel[props.variant] : 'text-text-secondary'),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <button
    v-bind="restAttrs"
    type="button"
    :aria-pressed="props.isSelected"
    :data-pill-selected="props.isSelected ? '' : undefined"
    :data-pill-variant="props.variant"
    :class="classes"
    @click="emit('select')"
  >
    <span aria-hidden="true" :class="hoverClasses" />
    <component :is="props.icon" v-if="props.icon" :class="iconClasses" aria-hidden="true" />
    <span :class="labelClasses"><slot /></span>
  </button>
</template>
