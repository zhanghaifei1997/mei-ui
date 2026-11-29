<script lang="ts">
/**
 * Ported from BoardUI `components/base/color-picker/color-picker.tsx` (`Editor`, MIT).
 * Internal: the colour controls — a saturation and brightness field, a hue rail,
 * an optional opacity rail over a checkerboard, a hex row, and an optional row
 * of preset swatches — all bound to the nearest MeiColorPicker / MeiColorWell.
 */
export interface ColorEditorProps {
  showAlpha?: boolean;
  swatches?: string[];
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs } from 'vue';
import {
  ColorAreaArea,
  ColorAreaRoot,
  ColorAreaThumb,
  ColorFieldInput,
  ColorFieldRoot,
  ColorSliderRoot,
  ColorSliderThumb,
  ColorSliderTrack,
  ColorSwatch,
  ColorSwatchPickerItem,
  ColorSwatchPickerRoot,
} from 'reka-ui';
import { cx } from '@/utils/cx';
import { colorName } from './color-name';
import { useColorEditor } from './color-picker-context';
import { COLOR_CHECKERBOARD_CLASS, COLOR_HAIRLINE_CLASS, COLOR_THUMB_CLASS, hueColor, toHsbColor } from './color-picker-styles';

defineOptions({ name: 'MeiColorEditor', inheritAttrs: false });

withDefaults(defineProps<ColorEditorProps>(), { showAlpha: false });
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const editor = useColorEditor();

const value = editor.value;
// The area and the hue rail work in HSB (see `toHsbColor`)
const hsbModel = computed(() => toHsbColor(value.value));

/* React Aria's `isDragging` on a thumb: the pointer went down on it and has not come up */
const dragging = ref(false);
const startDrag = () => {
  dragging.value = true;
  window.addEventListener('pointerup', endDrag, { once: true });
  window.addEventListener('pointercancel', endDrag, { once: true });
};
const endDrag = () => {
  dragging.value = false;
};
onBeforeUnmount(() => {
  window.removeEventListener('pointerup', endDrag);
  window.removeEventListener('pointercancel', endDrag);
});
const thumbAttrs = computed(() => ({ 'data-dragging': dragging.value || undefined, onPointerdown: startDrag }));

// The hue rail's thumb carries the pure hue; the others carry the colour itself
const hueThumbStyle = computed(() => ({ backgroundColor: hueColor(value.value) }));
const colorThumbStyle = computed(() => ({ backgroundColor: value.value }));
const swatchStyle = { backgroundColor: 'var(--reka-color-swatch-color)' };

// React Aria commits the hex field on blur only; Enter commits it too, and
// focus stays in the field.
const commitOnEnter = (event: KeyboardEvent) => {
  if (event.key !== 'Enter') return;
  const input = event.currentTarget as HTMLInputElement;
  input.blur();
  input.focus();
};
const hexClasses =
  'h-8 w-full min-w-0 rounded-2lg bg-background-tertiary-default px-2.5 font-mono text-[13px] text-text-primary uppercase outline-none ring-2 ring-transparent ring-inset transition-[background-color,box-shadow] duration-150 ease focus:bg-background-primary-default focus:ring-border-focus-ring';

const swatchItemClasses = computed(() =>
  cx(
    'group/swatch relative aspect-square w-full cursor-pointer rounded-full outline-none transition-[scale] duration-150 ease-out hover:scale-110',
    'data-[highlighted]:ring-2 data-[highlighted]:ring-border-focus-ring data-[highlighted]:ring-offset-2',
  ),
);
const selectedRingClasses =
  'pointer-events-none absolute inset-0 rounded-full opacity-0 shadow-[inset_0_0_0_2px_#fff,inset_0_0_0_3px_rgb(0_0_0/0.25)] transition-opacity duration-150 group-data-[selected]/swatch:opacity-100';

const classes = computed(() => cx('flex w-[228px] max-w-full flex-col gap-2.5', attrs.class as string | undefined));
</script>

<template>
  <div v-bind="restAttrs" :class="classes">
    <ColorAreaRoot
      v-slot="{ style }"
      :model-value="hsbModel"
      color-space="hsb"
      x-channel="saturation"
      y-channel="brightness"
      @update:model-value="editor.setValue"
    >
      <ColorAreaArea :style="style" class="relative aspect-[3/2] w-full shrink-0 cursor-crosshair rounded-2xl">
        <span aria-hidden="true" :class="cx(COLOR_HAIRLINE_CLASS, 'rounded-2xl')" />
        <!-- Reka 给滑块写的是英文通道名，这里盖成中文 -->
        <ColorAreaThumb v-bind="thumbAttrs" aria-label="饱和度和亮度" aria-roledescription="颜色滑块" :class="COLOR_THUMB_CLASS" :style="colorThumbStyle" />
      </ColorAreaArea>
    </ColorAreaRoot>

    <!-- The root is a flex row so the (inline) track is blockified and gets its height -->
    <ColorSliderRoot
      :model-value="hsbModel"
      color-space="hsb"
      channel="hue"
      class="flex w-full"
      @update:model-value="editor.setValue"
    >
      <ColorSliderTrack class="relative block h-3 w-full cursor-pointer rounded-full">
        <span aria-hidden="true" :class="cx(COLOR_HAIRLINE_CLASS, 'rounded-full')" />
        <ColorSliderThumb v-bind="thumbAttrs" aria-label="色相" aria-roledescription="颜色滑块" :class="cx(COLOR_THUMB_CLASS, 'top-1/2 -mt-2')" :style="hueThumbStyle" />
      </ColorSliderTrack>
    </ColorSliderRoot>

    <ColorSliderRoot
      v-if="showAlpha"
      :model-value="hsbModel"
      channel="alpha"
      class="flex w-full"
      @update:model-value="editor.setValue"
    >
      <div :class="cx('relative h-3 w-full rounded-full', COLOR_CHECKERBOARD_CLASS)">
        <ColorSliderTrack class="relative block h-3 w-full cursor-pointer rounded-full">
          <span aria-hidden="true" :class="cx(COLOR_HAIRLINE_CLASS, 'rounded-full')" />
          <ColorSliderThumb v-bind="thumbAttrs" aria-label="透明度" aria-roledescription="颜色滑块" :class="cx(COLOR_THUMB_CLASS, 'top-1/2 -mt-2')" :style="colorThumbStyle" />
        </ColorSliderTrack>
      </div>
    </ColorSliderRoot>

    <div class="flex items-center gap-2">
      <ColorSwatch
        :color="value"
        :label="colorName(value)"
        class="relative size-8 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)]"
        :style="swatchStyle"
      />
      <ColorFieldRoot :model-value="value" aria-label="十六进制颜色值" class="min-w-0 flex-1" @update:model-value="editor.setValue">
        <ColorFieldInput dir="ltr" :spellcheck="false" :class="hexClasses" @keydown="commitOnEnter" />
      </ColorFieldRoot>
    </div>

    <ColorSwatchPickerRoot
      v-if="swatches?.length"
      :model-value="value"
      aria-label="预设颜色"
      class="grid grid-cols-7 gap-1.5 pt-0.5"
      @update:model-value="editor.setValue"
    >
      <ColorSwatchPickerItem
        v-for="swatch in swatches"
        :key="swatch"
        :value="swatch"
        :aria-label="colorName(swatch)"
        :data-selected="value === swatch || undefined"
        :class="swatchItemClasses"
      >
        <ColorSwatch :color="swatch" :label="colorName(swatch)" class="size-full rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)]" :style="swatchStyle" />
        <!-- Selected: a white ring inside a dark hairline reads on any colour. -->
        <span aria-hidden="true" :class="selectedRingClasses" />
      </ColorSwatchPickerItem>
    </ColorSwatchPickerRoot>
  </div>
</template>
