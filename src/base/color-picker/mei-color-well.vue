<script lang="ts">
/**
 * Ported from BoardUI `components/base/color-picker/color-picker.tsx` (`ColorWell`, MIT).
 * A round swatch that opens the colour editor in a popover.
 *
 *   <MeiColorWell v-model="color" aria-label="Brand color" />
 *   <MeiColorWell v-model="color" placement="bottom end" show-alpha :swatches="presets" well-class-name="size-6" />
 *
 * `v-model` is a CSS colour string (hex).
 */
export interface ColorWellProps extends ColorPickerProps {
  /** Names the swatch button and its popover. Default "Color". */
  ariaLabel?: string;
  /** Where the editor opens. Default "bottom start". */
  placement?: OverlayPlacement;
  /** Classes on the swatch button, e.g. a size. Default 32px. */
  wellClassName?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { ColorSwatch } from 'reka-ui';
import { cx } from '@/utils/cx';
import type { OverlayPlacement } from '@/aria/floating';
import MeiPopover from '@/base/popover/mei-popover.vue';
import MeiPopoverTrigger from '@/base/popover/mei-popover-trigger.vue';
import type { ColorPickerProps } from './mei-color-picker.vue';
import MeiColorEditor from './mei-color-editor.vue';
import { provideColorEditor } from './color-picker-context';
import { colorName } from './color-name';
import { useColorValue } from './use-color-value';

defineOptions({ name: 'MeiColorWell', inheritAttrs: false });

const props = withDefaults(defineProps<ColorWellProps>(), {
  modelValue: undefined,
  value: undefined,
  showAlpha: false,
  ariaLabel: '颜色',
  placement: 'bottom start',
  wellClassName: undefined,
});
const emit = defineEmits<{
  'update:modelValue': [value: string];
  change: [value: string];
}>();
const attrs = useAttrs();

const { value, setValue } = useColorValue(props, (next) => {
  emit('update:modelValue', next);
  emit('change', next);
});
provideColorEditor({ value, setValue });

const label = computed(() => props.ariaLabel);
const swatchStyle = { backgroundColor: 'var(--reka-color-swatch-color)' };
const wellClasses = computed(() =>
  cx(
    'relative size-8 shrink-0 cursor-pointer rounded-full outline-none transition-[scale] duration-150 ease-out hover:scale-110',
    'focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2',
    attrs.class as string | undefined,
    props.wellClassName,
  ),
);
</script>

<template>
  <MeiPopoverTrigger>
    <button type="button" :aria-label="label" :class="wellClasses">
      <ColorSwatch :color="value" :label="colorName(value)" class="size-full rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]" :style="swatchStyle" />
    </button>
    <MeiPopover :aria-label="label" :placement="props.placement" class="w-[248px] rounded-3xl" dialog-class-name="p-1">
      <MeiColorEditor class="w-full" :show-alpha="props.showAlpha" :swatches="props.swatches" />
    </MeiPopover>
  </MeiPopoverTrigger>
</template>
