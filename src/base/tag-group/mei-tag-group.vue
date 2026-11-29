<script lang="ts">
/**
 * Ported from BoardUI `components/base/tag-group/tag-group.tsx` (`TagGroup`, MIT).
 *
 * Tag group — a set of tags to filter by, pick from, or prune: topics,
 * skills, recipients, labels on a ticket.
 *
 *   <MeiTagGroup label="主题" selection-mode="multiple" v-model="picked">
 *     <MeiTag id="design">设计</MeiTag>
 *     <MeiTag id="engineering">工程</MeiTag>
 *   </MeiTagGroup>
 *
 *   <MeiTagGroup label="技能" :items="skills" :on-remove="(keys) => drop(keys)" />
 *
 * Tags take Chip's colours (neutral by default) at 28px, or 24px with
 * `size="small"`. With a `selectionMode`, tags toggle and a selected tag fills
 * with the accent colour. With an `onRemove` handler, each tag gets a small
 * remove button and Backspace or Delete removes the focused tag.
 *
 * The group is a grid: Tab enters it once, arrows move between tags, Space and
 * Enter toggle selection, and screen readers hear each label and whether it
 * is selected.
 */
export interface TagGroupProps {
  label?: string;
  hint?: string;
  /** Shown in place of the tags when there are none. */
  emptyState?: string;
  /** 28px tags (default) or 24px. */
  size?: TagSize;
  selectionMode?: TagSelectionMode;
  /** Controlled selected keys (`v-model`). */
  modelValue?: Iterable<ListKey>;
  /** React Aria spelling of the controlled selection. */
  selectedKeys?: Iterable<ListKey>;
  defaultSelectedKeys?: Iterable<ListKey>;
  /** Tags from data, instead of MeiTag children. */
  items?: TagItem[];
  /** Removing tags is allowed when this is given; called with the keys to drop. */
  onRemove?: (keys: Set<ListKey>) => void;
}

export interface TagItem {
  id: ListKey;
  label: string;
  color?: ChipColor;
  icon?: IconComponent;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs, useId } from 'vue';
import { cx } from '@/utils/cx';
import type { ListKey } from '@/aria/listbox/list-navigation';
import type { ChipColor } from '@/base/badges/badge-styles';
import type { IconComponent } from '@/icons/create-icon';
import MeiHintText from '@/base/input/mei-hint-text.vue';
import MeiTag from './mei-tag.vue';
import { byDocumentOrder, provideTagGroup, type TagSelectionMode, type TagSize } from './tag-group-context';

defineOptions({ name: 'MeiTagGroup', inheritAttrs: false });

const props = withDefaults(defineProps<TagGroupProps>(), { size: 'medium', selectionMode: 'none' });
const emit = defineEmits<{
  'update:modelValue': [keys: Set<ListKey>];
  selectionChange: [keys: Set<ListKey>];
}>();
const attrs = useAttrs();
const slots = defineSlots<{ default?: () => unknown }>();

const toSet = (keys: Iterable<ListKey> | undefined) => new Set<ListKey>(keys ?? []);

// The selection lives here unless the consumer controls it
const inner = ref<Set<ListKey>>(toSet(props.defaultSelectedKeys));
const selected = computed<Set<ListKey>>(() =>
  props.modelValue !== undefined || props.selectedKeys !== undefined ? toSet(props.modelValue ?? props.selectedKeys) : inner.value,
);
const selectionMode = computed<TagSelectionMode>(() => props.selectionMode);
const allowsRemoving = computed(() => typeof props.onRemove === 'function');

const toggle = (key: ListKey) => {
  if (props.selectionMode === 'none') return;
  const next = new Set(props.selectionMode === 'single' ? [] : selected.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  inner.value = next;
  emit('update:modelValue', next);
  emit('selectionChange', next);
};
const remove = (key: ListKey) => {
  props.onRemove?.(new Set([key]));
  if (selected.value.has(key)) {
    const next = new Set(selected.value);
    next.delete(key);
    inner.value = next;
    emit('update:modelValue', next);
    emit('selectionChange', next);
  }
};

// Tags register as they mount; navigation compares their document position
const tags = ref<{ key: ListKey; element: HTMLElement }[]>([]);
const registerTag = (key: ListKey, element: HTMLElement) => {
  if (!tags.value.some((tag) => tag.element === element)) tags.value = [...tags.value, { key, element }];
};
const unregisterTag = (_key: ListKey, element: HTMLElement) => {
  tags.value = tags.value.filter((tag) => tag.element !== element);
};
const focusedKey = ref<ListKey | null>(null);
const setFocusedKey = (key: ListKey | null) => {
  focusedKey.value = key;
};
const moveFocus = (from: ListKey, delta: number) => {
  const ordered = [...tags.value].sort(byDocumentOrder);
  const index = ordered.findIndex((tag) => tag.key === from);
  if (index < 0 || ordered.length === 0) return;
  const target = ordered[(index + delta + ordered.length) % ordered.length];
  if (!target) return;
  focusedKey.value = target.key;
  target.element.focus();
};
onBeforeUnmount(() => {
  tags.value = [];
});

provideTagGroup({
  size: computed(() => props.size),
  selectionMode,
  selected,
  allowsRemoving,
  toggle,
  remove,
  focusedKey,
  setFocusedKey,
  moveFocus,
  registerTag,
  unregisterTag,
});

const labelId = useId();
const isEmpty = computed(() => props.items !== undefined ? props.items.length === 0 : tags.value.length === 0);

const classes = computed(() => cx('flex flex-col items-start gap-1.5', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-bind="restAttrs" :class="classes">
    <label v-if="props.label" :id="labelId" data-label="true" class="flex cursor-default items-center gap-0.5 text-body-medium text-text-primary">
      {{ props.label }}
    </label>
    <div
      role="grid"
      :aria-labelledby="props.label ? labelId : ($attrs['aria-label'] as string | undefined)"
      :aria-multiselectable="props.selectionMode === 'multiple' || undefined"
      class="flex flex-wrap gap-1.5 outline-none"
    >
      <template v-if="props.items">
        <MeiTag v-for="item in props.items" :key="item.id" :id="item.id" :color="item.color" :icon="item.icon">{{ item.label }}</MeiTag>
      </template>
      <template v-else>
        <slot />
      </template>
      <span v-if="isEmpty && props.emptyState" class="py-1 text-body-regular text-text-tertiary">{{ props.emptyState }}</span>
    </div>
    <MeiHintText v-if="props.hint">{{ props.hint }}</MeiHintText>
  </div>
</template>
