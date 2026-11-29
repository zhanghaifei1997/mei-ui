<script lang="ts">
/**
 * Ported from BoardUI `components/base/color-picker/color-picker.tsx` (`ColorPicker`, MIT).
 *
 * Color picker — choose a colour by eye or by hex: a brand colour, a label, a
 * chart series.
 *
 *   <MeiColorPicker v-model="color" />
 *   <MeiColorPicker v-model="color" show-alpha :swatches="['#3b82f6', '#22c55e']" />
 *
 * A saturation and brightness field and a hue rail, both with the slider's
 * white embossed thumb, and a hex row on the input's tertiary surface.
 * `showAlpha` adds an opacity rail over a checkerboard, and `swatches` adds a
 * row of presets. Each control is reachable by keyboard (arrows nudge, Page
 * keys take bigger steps), and the hex field takes any CSS colour and commits
 * on Enter or blur. `v-model` is a CSS colour string (hex).
 */
export interface ColorPickerProps {
  /** Controlled colour (`v-model`). */
  modelValue?: string | null;
  /** React Aria spelling of the controlled colour. */
  value?: string | null;
  defaultValue?: string;
  /** Add an opacity rail. Default false. */
  showAlpha?: boolean;
  /** Preset colours, as CSS colour strings, in a row under the editor. */
  swatches?: string[];
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import MeiColorEditor from './mei-color-editor.vue';
import { provideColorEditor } from './color-picker-context';
import { useColorValue } from './use-color-value';

defineOptions({ name: 'MeiColorPicker', inheritAttrs: false });

const props = withDefaults(defineProps<ColorPickerProps>(), { modelValue: undefined, value: undefined, showAlpha: false });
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
</script>

<template>
  <!-- `class` goes to the editor, as upstream's `className` does -->
  <MeiColorEditor v-bind="attrs" :show-alpha="props.showAlpha" :swatches="props.swatches" />
</template>
