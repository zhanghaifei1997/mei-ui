<script lang="ts">
/**
 * The Vue counterpart of React Aria's `OverlayArrow`: the absolutely
 * positioned box that keeps a caret centred on the trigger and pinned to the
 * panel's edge. It exposes the resolved `placement` so the caret can be drawn
 * per side (BoardUI ships one hand-drawn caret per placement rather than a
 * rotated glyph). Use it inside MeiTooltip / MeiPopover.
 *
 *   <MeiOverlayArrow v-slot="{ placement }">
 *     <svg :width="TOOLTIP_CARETS[placement].width" …><path :d="TOOLTIP_CARETS[placement].path" /></svg>
 *   </MeiOverlayArrow>
 */
export interface OverlayArrowProps {
  /** Hide the caret when it could not be centred on the trigger. Default true. */
  hideWhenShifted?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, onUnmounted, ref } from 'vue';
import { FloatingPanelKey } from './floating-panel-context';

defineOptions({ name: 'MeiOverlayArrow' });

const props = withDefaults(defineProps<OverlayArrowProps>(), { hideWhenShifted: true });
const context = inject(FloatingPanelKey, null);

const element = ref<HTMLElement | null>(null);

// Register the arrow with the positioning engine so its size feeds the offset
const setRef = (el: unknown) => {
  element.value = (el as HTMLElement | null) ?? null;
  if (context) context.arrowElement.value = element.value;
};

const style = computed(() => {
  const arrowStyle = context?.arrowStyle.value;
  if (!arrowStyle) return undefined;
  if (props.hideWhenShifted) return arrowStyle;
  return { ...arrowStyle, visibility: undefined };
});

onUnmounted(() => {
  if (context && context.arrowElement.value === element.value) context.arrowElement.value = null;
});
</script>

<template>
  <div v-if="context" :ref="setRef" :style="style" :data-placement="context.placement.value">
    <slot :placement="context.placement.value" />
  </div>
</template>
