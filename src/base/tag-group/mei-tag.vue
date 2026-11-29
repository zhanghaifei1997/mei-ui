<script lang="ts">
/**
 * Ported from BoardUI `components/base/tag-group/tag-group.tsx` (`Tag`, MIT).
 * One tag of a MeiTagGroup. `id` is what the group's selection and removal
 * refer to.
 *
 *   <MeiTag id="design" color="blue" :icon="RiPaletteLine">设计</MeiTag>
 */
export interface TagProps {
  id: ListKey;
  /** Chip's colour pair. Default neutral. */
  color?: ChipColor;
  /** Remix Icon before the label. */
  icon?: IconComponent;
  /** The text assistive technology and typeahead use. Defaults to the slot's text. */
  textValue?: string;
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs } from 'vue';
import { RiCloseLine } from '@/icons/generated/index';
import type { IconComponent } from '@/icons/create-icon';
import type { ListKey } from '@/aria/listbox/list-navigation';
import type { ChipColor } from '@/base/badges/badge-styles';
import { CHIP_COLORS } from '@/base/badges/badge-styles';
import { useFocusRing } from '@/aria/focus';
import { useHover } from '@/aria/hover';
import { cx } from '@/utils/cx';
import { useTagGroup } from './tag-group-context';

defineOptions({ name: 'MeiTag', inheritAttrs: false });

const props = withDefaults(defineProps<TagProps>(), { color: 'neutral', isDisabled: false });
const attrs = useAttrs();
const slots = defineSlots<{ default?: () => unknown }>();
const group = useTagGroup();

const cellRef = ref<HTMLElement | null>(null);
const { isHovered } = useHover(cellRef);
// The hook marks the tag with `data-focus-visible` for the ring classes
const { isFocusVisible } = useFocusRing(cellRef, { within: false });

onMounted(() => {
  if (cellRef.value) group?.registerTag(props.id, cellRef.value);
});
onBeforeUnmount(() => {
  if (cellRef.value) group?.unregisterTag(props.id, cellRef.value);
});

const size = computed(() => group?.size.value ?? 'medium');
const selectionMode = computed(() => group?.selectionMode.value ?? 'none');
const allowsSelection = computed(() => selectionMode.value !== 'none');
const isSelected = computed(() => group?.selected.value.has(props.id) ?? false);
const allowsRemoving = computed(() => group?.allowsRemoving.value ?? false);
const isFocused = computed(() => group?.focusedKey.value === props.id);

// Only a selectable, unselected tag reacts to hover
const hoverStyle = computed(() => allowsSelection.value && !isSelected.value && isHovered.value);

const classes = computed(() =>
  cx(
    'inline-flex max-w-full items-center gap-1 rounded-lg outline-none',
    'transition-[background-color,color,box-shadow,filter] duration-150 ease-out',
    size.value === 'small' ? 'h-6 px-1.5 text-caption-1-medium' : 'h-7 px-2 text-body-medium',
    allowsRemoving.value && (size.value === 'small' ? 'pe-0.5' : 'pe-1'),
    isSelected.value ? 'bg-accent-500 text-white' : CHIP_COLORS[props.color],
    allowsSelection.value ? 'cursor-pointer' : 'cursor-default',
    hoverStyle.value && (props.color === 'neutral' ? 'bg-background-tertiary-hover' : 'brightness-95'),
    isFocusVisible.value && 'ring-2 ring-border-focus-ring',
    props.isDisabled && 'cursor-not-allowed opacity-50',
    attrs.class as string | undefined,
  ),
);
const removeClasses = computed(() =>
  cx(
    'flex shrink-0 cursor-pointer items-center justify-center rounded-md opacity-60 outline-none',
    'transition-[opacity,background-color] duration-150 ease-out hover:bg-current/15 hover:opacity-100',
    size.value === 'small' ? 'size-4' : 'size-5',
  ),
);

const onClick = () => {
  if (props.isDisabled) return;
  group?.toggle(props.id);
};
const onKeydown = (event: KeyboardEvent) => {
  if (!group || props.isDisabled) return;
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      event.preventDefault();
      group.moveFocus(props.id, 1);
      break;
    case 'ArrowLeft':
    case 'ArrowUp':
      event.preventDefault();
      group.moveFocus(props.id, -1);
      break;
    case ' ':
    case 'Enter':
      event.preventDefault();
      group.toggle(props.id);
      break;
    case 'Backspace':
    case 'Delete':
      if (allowsRemoving.value) {
        event.preventDefault();
        group.remove(props.id);
      }
      break;
    default:
  }
};
const onRemoveClick = (event: MouseEvent) => {
  // The remove button belongs to the tag; keep that click from toggling it
  event.stopPropagation();
  group?.remove(props.id);
};

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div role="row" :aria-selected="allowsSelection ? isSelected : undefined">
    <div
      ref="cellRef"
      v-bind="restAttrs"
      role="gridcell"
      :aria-selected="allowsSelection ? isSelected : undefined"
      :aria-disabled="props.isDisabled || undefined"
      :tabindex="isFocused ? 0 : -1"
      :class="classes"
      @click="onClick"
      @keydown="onKeydown"
      @focusin="group && group.setFocusedKey(props.id)"
    >
      <component :is="props.icon" v-if="props.icon" aria-hidden="true" :class="cx('shrink-0', size === 'small' ? 'size-3.5' : 'size-4')" />
      <span role="rowheader" class="truncate"><slot /></span>
      <button v-if="allowsRemoving" type="button" aria-label="移除" :class="removeClasses" @click="onRemoveClick">
        <RiCloseLine aria-hidden="true" :class="size === 'small' ? 'size-3' : 'size-3.5'" />
      </button>
    </div>
  </div>
</template>
