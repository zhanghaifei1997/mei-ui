<script lang="ts">
/**
 * Ported from BoardUI `components/base/buttons/button-group.tsx` (MIT).
 *
 * Button group — a row of secondary-style buttons fused into one control:
 * shared 1px border/button/default container with radius/2lg and shadow/xs,
 * items divided by 1px hairlines, only the outer corners rounded. The classic
 * toolbar / filter pattern ("Left | Center | Right").
 *
 * Sizing follows Button's secondary sizes:
 *   medium  h=36, px=12, Body 1/Medium, 20px icons
 *   small   h=32, px=10, Body 1/Medium, 18px icons
 *
 * Items can be text, icon + text, or icon-only (pass `iconOnly` +
 * `aria-label`). A pressed/selected item keeps the hover fill — drive it from
 * state for single or multi select toolbars, or leave every item unselected
 * for pure action rows. For a full segmented switcher with an animated
 * thumb, see SegmentedControl instead.
 *
 *   <MeiButtonGroup aria-label="Alignment">
 *     <MeiButtonGroupItem :leading-icon="RiAlignLeft" selected>Left</MeiButtonGroupItem>
 *     <MeiButtonGroupItem :leading-icon="RiAlignCenter">Center</MeiButtonGroupItem>
 *   </MeiButtonGroup>
 */
export interface ButtonGroupProps {
  /** Item height and type scale; items inherit it. Default `medium`. */
  size?: 'medium' | 'small';
}
</script>

<script setup lang="ts">
import { computed, toRef, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';
import { provideButtonGroupSize } from './button-group-context';

defineOptions({ name: 'MeiButtonGroup' });

const props = withDefaults(defineProps<ButtonGroupProps>(), { size: 'medium' });
provideButtonGroupSize(toRef(props, 'size'));
const attrs = useAttrs();

const styles = sortCx({
  group: [
    'inline-flex items-stretch isolate',
    'rounded-2lg border border-border-button-group bg-background-primary-default shadow-xs',
    // Hairlines between items, outer corners rounded on the first/last item
    'divide-x divide-border-button-default overflow-hidden',
  ].join(' '),
});

const groupAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const classes = computed(() => cx(styles.group, attrs.class as string | undefined));
</script>

<template>
  <div v-bind="groupAttrs" role="group" :data-size="props.size" :class="classes"><slot /></div>
</template>
