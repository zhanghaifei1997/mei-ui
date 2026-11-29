<script lang="ts">
/**
 * Ported from BoardUI `components/base/segmented-control/segmented-control.tsx` (MIT).
 * Figma source: Board UI → dashboard 1 Weekly/Monthly/Yearly switch (node 3731:3096).
 *
 * Single-select segmented control.
 *   track    bg background/tertiary/default, p 4, radius 10 (radius/2lg), gap 2
 *   segment  px 10, py 4, radius/md (6px)
 *     selected    bg segmented-control/selected (white in light), shadow/2xs, Body 1/Medium,
 *                 text/primary
 *     unselected  transparent, Body 1/Regular, text/secondary
 *
 * Arrow keys move focus, Space/Enter selects, and the selection can't be emptied.
 *
 *   <MeiSegmentedControl v-model="period" aria-label="周期">
 *     <MeiSegmentedControlItem id="weekly">每周</MeiSegmentedControlItem>
 *     <MeiSegmentedControlItem id="monthly">每月</MeiSegmentedControlItem>
 *   </MeiSegmentedControl>
 *
 * `solid` (default) is the Figma design — tertiary track, white thumb behind
 * the selected segment. `plain` drops the track background and the thumb; the
 * selected segment reads only through its text weight/color.
 *
 * React Aria's spellings also work: `selectedKeys`, `defaultSelectedKeys` and
 * `@selection-change` / `on-selection-change` (the selected key, as a set).
 */
export type SegmentedControlVariant = 'solid' | 'plain';

export interface SegmentedControlProps {
  /** Controlled selected id (`v-model`). */
  modelValue?: ListKey;
  /** React Aria spelling: the selected key, as a set (the first one counts). */
  selectedKeys?: Iterable<ListKey>;
  defaultSelectedKeys?: Iterable<ListKey>;
  variant?: SegmentedControlVariant;
  isDisabled?: boolean;
  /** Names the control for screen readers. */
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, useAttrs } from 'vue';
import { ToggleGroupItem, ToggleGroupRoot } from 'reka-ui';
import { cx } from '@/utils/cx';
import { unwrapElement } from '@/aria/trigger-slot';
import { provideSegmentedControl } from './segmented-control-context';
import type { ListKey } from '@/aria/listbox/list-navigation';

defineOptions({ name: 'MeiSegmentedControl', inheritAttrs: false });

const props = withDefaults(defineProps<SegmentedControlProps>(), {
  variant: 'solid',
  isDisabled: false,
  modelValue: undefined,
  selectedKeys: undefined,
  defaultSelectedKeys: undefined,
});
const emit = defineEmits<{
  'update:modelValue': [key: ListKey];
  change: [key: ListKey];
  selectionChange: [keys: Set<ListKey>];
}>();
const attrs = useAttrs();

const firstOf = (keys: Iterable<ListKey> | undefined): ListKey | undefined => (keys === undefined ? undefined : [...keys][0]);

// The selection lives here unless the consumer controls it.
const inner = ref<ListKey | undefined>(firstOf(props.defaultSelectedKeys));
const selected = computed<ListKey | undefined>(() => props.modelValue ?? firstOf(props.selectedKeys) ?? inner.value);
provideSegmentedControl({ selected });

// React Aria announces a single-selection group as a radio group (the live
// bundle sets role="radiogroup" on it and role="radio" + aria-checked on the
// buttons); Reka renders a plain group of pressed buttons, so the roles are
// restated here. The role is set on the element after mount: Reka's own
// `role="group"` prop wins over a fallthrough attribute.
const groupAttrs = computed(() => ({
  'aria-disabled': props.isDisabled || undefined,
}));

/* Reka's single toggle group empties itself when the pressed item is pressed
   again, so it is always driven from here and that case is dropped. An empty
   string stands for "nothing selected" — it is never undefined, which keeps
   Reka controlled (see `useVModel`'s passive mode). */
const onUpdate = (value: unknown) => {
  if (value === undefined || value === null || value === '') return;
  const key = value as ListKey;
  inner.value = key;
  emit('update:modelValue', key);
  emit('change', key);
  emit('selectionChange', new Set([key]));
};

const classes = computed(() =>
  cx(
    'relative inline-flex items-start gap-0.5 rounded-2lg',
    props.variant === 'solid' && 'bg-segmented-control-background p-1',
    attrs.class as string | undefined,
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

/* The thumb: measured from the selected segment, so labels of any width work. */
type Thumb = { left: number; top: number; width: number; height: number };
const rootRef = shallowRef<{ $el?: unknown } | null>(null);
const thumb = shallowRef<Thumb | null>(null);

onMounted(() => {
  const el = unwrapElement(rootRef.value);
  if (!el) return;
  el.setAttribute('role', 'radiogroup');
  const measure = () => {
    const selected = el.querySelector<HTMLElement>('[data-state="on"]');
    if (!selected) {
      thumb.value = null;
      return;
    }
    thumb.value = { left: selected.offsetLeft, top: selected.offsetTop, width: selected.offsetWidth, height: selected.offsetHeight };
  };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(el);
  const observeItems = () => el.querySelectorAll('button').forEach((item) => observer.observe(item));
  observeItems();
  const mutation = new MutationObserver(() => {
    observeItems();
    measure();
  });
  mutation.observe(el, { attributes: true, childList: true, characterData: true, subtree: true, attributeFilter: ['data-state'] });
  onUnmounted(() => {
    mutation.disconnect();
    observer.disconnect();
  });
});

const thumbStyle = computed(() =>
  thumb.value
    ? { transform: `translate(${thumb.value.left}px, ${thumb.value.top}px)`, width: `${thumb.value.width}px`, height: `${thumb.value.height}px` }
    : undefined,
);
</script>

<template>
  <ToggleGroupRoot
    v-bind="{ ...restAttrs, ...groupAttrs }"
    ref="rootRef"
    type="single"
    :model-value="selected ?? ''"
    :disabled="props.isDisabled"
    :aria-label="props.ariaLabel"
    :class="classes"
    @update:model-value="onUpdate"
  >
    <span
      v-if="props.variant === 'solid' && thumb"
      aria-hidden="true"
      class="pointer-events-none absolute left-0 top-0 rounded-md bg-segmented-control-selected-background shadow-2xs transition-[transform,width,height] duration-200 ease"
      :style="thumbStyle"
    />
    <slot />
  </ToggleGroupRoot>
</template>
