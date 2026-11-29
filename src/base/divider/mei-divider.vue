<script lang="ts">
/**
 * Ported from BoardUI `components/base/divider/divider.tsx` (MIT).
 * Horizontal content divider with three BoardUI surface treatments.
 *
 * `single` places content within one continuous hairline, `double` frames it
 * with a line above and below, and `fill` uses the secondary surface color.
 * Content stays completely composable, so labels, buttons, and small controls
 * can share the same primitive.
 *
 *   <MeiDivider />
 *   <MeiDivider>or</MeiDivider>
 *   <MeiDivider variant="fill" align="start">Today</MeiDivider>
 */
export type DividerVariant = 'single' | 'double' | 'fill';
export type DividerAlign = 'start' | 'center' | 'end';

export interface DividerProps {
  /** Single hairline, two framing hairlines, or a soft filled strip. */
  variant?: DividerVariant;
  /** Positions the divider content while keeping the remaining line flexible. */
  align?: DividerAlign;
  /** Extra classes for the content wrapper. */
  contentClassName?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx, sortCx } from '@/utils/cx';
import { hasSlotContent } from '@/utils/vnode';

defineOptions({ name: 'MeiDivider', inheritAttrs: false });

const props = withDefaults(defineProps<DividerProps>(), { variant: 'single', align: 'center' });
const attrs = useAttrs();
const slots = defineSlots<{ default?: () => unknown }>();

const styles = sortCx({
  root: 'w-full',
  line: 'h-px min-w-0 flex-1 bg-separator-border',
  content: 'shrink-0 text-body-medium text-text-secondary',
  align: {
    start: 'justify-start',
    center: 'justify-center',
    end: 'justify-end',
  },
  withContent: {
    single: 'flex items-center gap-3',
    double: 'flex items-center border-y border-separator-border py-2.5',
    fill: 'flex items-center rounded-2lg bg-background-secondary-default px-4 py-2.5',
  },
  empty: {
    single: 'h-px bg-separator-border',
    double: 'h-2 border-y border-separator-border',
    fill: 'h-2 rounded-full bg-background-secondary-default',
  },
});

const hasContent = computed(() => hasSlotContent(slots.default));
const showLeadingLine = computed(() => props.variant === 'single' && props.align !== 'start');
const showTrailingLine = computed(() => props.variant === 'single' && props.align !== 'end');

const classes = computed(() =>
  cx(styles.root, hasContent.value ? styles.withContent[props.variant] : styles.empty[props.variant], hasContent.value && styles.align[props.align], attrs.class as string | undefined),
);
const contentClasses = computed(() => cx(styles.content, props.contentClassName));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-if="!hasContent" v-bind="restAttrs" role="separator" aria-orientation="horizontal" :data-variant="props.variant" :class="classes" />
  <div v-else v-bind="restAttrs" :data-variant="props.variant" :data-align="props.align" :class="classes">
    <span v-if="showLeadingLine" aria-hidden="true" :class="styles.line" />
    <div :class="contentClasses"><slot /></div>
    <span v-if="showTrailingLine" aria-hidden="true" :class="styles.line" />
  </div>
</template>
