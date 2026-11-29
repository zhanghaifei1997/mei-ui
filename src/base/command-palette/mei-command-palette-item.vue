<script lang="ts">
/**
 * Ported from BoardUI `components/base/command-palette/command-palette.tsx` (`CommandPaletteItem`, MIT).
 * A row of the command palette list: an optional icon, the label, then a
 * muted description and a keyboard shortcut. The palette's highlight glides
 * behind the highlighted row, so rows themselves stay transparent. Rows whose
 * text does not match the query are hidden.
 *
 *   <MeiCommandPaletteItem id="home" :icon="RiHome5Line" description="Dashboard" shortcut="⌘1">Dashboard</MeiCommandPaletteItem>
 */
export interface CommandPaletteItemProps {
  /** The row's id, passed to the palette's `onAction` when it is run. */
  id: ListKey;
  /** Remix Icon before the label. */
  icon?: IconComponent;
  /** Muted text at the end of the row, e.g. the section or a path. */
  description?: string;
  /** Keyboard shortcut shown at the end of the row, e.g. "⌘N". */
  shortcut?: string;
  /** Typeahead/filter text when the label is not a string. Defaults to the row's text. */
  textValue?: string;
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, inject, onMounted, ref, shallowRef, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import type { IconComponent } from '@/icons/create-icon';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { reportToListSection } from '@/aria/listbox/list-section';
import MeiKbd from '@/base/badges/mei-kbd.vue';
import { CommandPaletteContextKey } from './command-palette-context';

defineOptions({ name: 'MeiCommandPaletteItem', inheritAttrs: false });

const props = withDefaults(defineProps<CommandPaletteItemProps>(), { isDisabled: false });
const attrs = useAttrs();

const palette = inject(CommandPaletteContextKey, null);
if (!palette) throw new Error('MeiCommandPaletteItem must be inside a MeiCommandPalette');

const el = shallowRef<HTMLElement | null>(null);
const text = ref(props.textValue ?? '');
onMounted(() => {
  // A row without an explicit textValue is matched by its rendered text
  if (!text.value) text.value = (el.value?.textContent ?? '').trim();
});

const hidden = computed(() => !palette.matches(text.value));

const option = palette.list.useOption({
  key: props.id,
  textValue: () => text.value,
  disabled: () => props.isDisabled,
  hidden: () => hidden.value,
  el,
});
reportToListSection(
  () => props.id,
  () => hidden.value,
);

const classes = computed(() =>
  cx(
    // The highlight is the palette's gliding layer behind the list, so rows stay transparent
    'flex w-full shrink-0 cursor-pointer items-center gap-2.5 rounded-2lg px-2 py-1.5 text-start outline-none',
    'transition-[opacity,translate] duration-200 ease-out starting:opacity-0 motion-safe:starting:translate-y-1',
    'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
    attrs.class as string | undefined,
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const run = () => {
  if (props.isDisabled) return;
  palette.run(props.id);
};
</script>

<template>
  <div
    v-show="!hidden"
    ref="el"
    v-bind="{ ...restAttrs, ...option.attrs.value }"
    role="menuitem"
    :aria-disabled="props.isDisabled || undefined"
    :class="classes"
    @pointerenter="option.highlight"
    @pointermove="option.highlight"
    @click="run"
  >
    <span class="flex min-w-0 flex-1 items-center gap-2.5">
      <component :is="props.icon" v-if="props.icon" class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
      <span class="flex min-w-0 items-center gap-2 truncate text-body-medium text-text-primary"><slot /></span>
    </span>
    <span v-if="props.description" class="shrink-0 text-body-2-regular text-text-tertiary">{{ props.description }}</span>
    <MeiKbd v-if="props.shortcut">{{ props.shortcut }}</MeiKbd>
  </div>
</template>
