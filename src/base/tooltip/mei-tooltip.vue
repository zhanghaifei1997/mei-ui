<script lang="ts">
/**
 * Ported from BoardUI `components/base/tooltip/tooltip.tsx` (`Tooltip`, MIT).
 *
 * Light-surface tooltip, styled to match the card / dropdown family: white
 * surface, 1px border/button/default, radius/lg, shadow/dropdown, with a
 * filled caret per placement that faces the trigger. Must live inside a
 * MeiTooltipTrigger.
 *
 *   <MeiTooltipTrigger>
 *     <MeiIconButton :icon="RiInformationLine" aria-label="信息" />
 *     <MeiTooltip placement="top" size="md">提示文字</MeiTooltip>
 *   </MeiTooltipTrigger>
 */
export interface TooltipProps {
  placement?: OverlayPlacement;
  size?: TooltipSize;
  /** Show the little caret pointing at the trigger. Default true. */
  showArrow?: boolean;
  /** Distance from the trigger. Default 10 with the caret, 6 without. */
  offset?: number;
  crossOffset?: number;
  shouldFlip?: boolean;
  containerPadding?: number;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import MeiFloatingPanel from '@/aria/floating/mei-floating-panel.vue';
import MeiOverlayArrow from '@/aria/floating/mei-overlay-arrow.vue';
import type { OverlayPlacement } from '@/aria/floating';
import { cx } from '@/utils/cx';
import { useTooltipTrigger } from './tooltip-context';
import { TOOLTIP_CARET_CLASS, TOOLTIP_SURFACE, caretFor, tooltipSizes } from './tooltip-styles';
import type { TooltipSize } from './tooltip-styles';

defineOptions({ name: 'MeiTooltip', inheritAttrs: false });

const props = withDefaults(defineProps<TooltipProps>(), {
  placement: 'top',
  size: 'sm',
  showArrow: true,
  offset: undefined,
  crossOffset: 0,
  shouldFlip: true,
  containerPadding: 12,
});
const attrs = useAttrs();

const trigger = useTooltipTrigger();
if (!trigger) throw new Error('MeiTooltip must be inside a MeiTooltipTrigger');

const classes = computed(() => cx(TOOLTIP_SURFACE, tooltipSizes[props.size], attrs.class as string | undefined));
const offset = computed(() => props.offset ?? (props.showArrow ? 10 : 6));
const caretStyle = (shadow: string) => ({ filter: `drop-shadow(${shadow} rgb(0 0 0 / 0.05))` });
</script>

<template>
  <MeiFloatingPanel
    :open="trigger.isOpen.value"
    :placement="props.placement"
    :offset="offset"
    :cross-offset="props.crossOffset"
    :should-flip="props.shouldFlip"
    :container-padding="props.containerPadding"
    :exit-ms="200"
    :id="trigger.tooltipId"
    :class="classes"
    role="tooltip"
    @dismiss="trigger.closeNow"
  >
    <MeiOverlayArrow v-if="props.showArrow" v-slot="{ placement }">
      <svg
        :width="caretFor(placement).width"
        :height="caretFor(placement).height"
        :viewBox="`0 0 ${caretFor(placement).width} ${caretFor(placement).height}`"
        :class="TOOLTIP_CARET_CLASS"
        :style="caretStyle(caretFor(placement).shadow)"
        aria-hidden="true"
      >
        <path :d="caretFor(placement).path" />
      </svg>
    </MeiOverlayArrow>
    <slot />
  </MeiFloatingPanel>
</template>
