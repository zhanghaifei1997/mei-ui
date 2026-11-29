<script lang="ts">
/**
 * Ported from BoardUI `components/base/token-input/token-input.tsx` (`AriaMenuItem`, MIT).
 * Internal: one row of a suggestion menu. Hover and the arrows share the
 * highlight; a click chooses the item.
 */
export interface TokenSuggestionRowProps {
  item: TokenSuggestion;
  /** The trigger's custom row content, if it has one. */
  custom?: (item: TokenSuggestion) => unknown;
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { cx } from '@/utils/cx';
import { useSuggestionList } from './suggestion-list-context';
import type { TokenSuggestion } from './token-input-engine';

defineOptions({ name: 'MeiTokenSuggestionRow', inheritAttrs: false });

const props = defineProps<TokenSuggestionRowProps>();
const emit = defineEmits<{ choose: [item: TokenSuggestion] }>();
const list = useSuggestionList();

const rowRef = ref<HTMLElement | null>(null);
const option = list.useOption({
  key: props.item.id,
  textValue: () => props.item.label,
  disabled: () => Boolean(props.item.isDisabled),
  el: rowRef,
});

// A Menu rather than a ListBox: its rows take the highlight on hover, so the
// pointer and the arrows share one highlighted row.
const classes = computed(() =>
  cx(
    'flex w-full shrink-0 cursor-pointer items-center gap-2 rounded-[10px] px-2 py-1.5 text-start outline-none transition-colors duration-100 ease-out',
    'data-[highlighted]:bg-dropdown-item-hover-background',
    'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
  ),
);
const attrs = computed(() => ({ ...option.attrs.value, role: 'menuitem' }));
const choose = () => {
  if (props.item.isDisabled) return;
  emit('choose', props.item);
};
</script>

<template>
  <div :ref="(el) => (rowRef = el as HTMLElement | null)" v-bind="attrs" :class="classes" @pointerenter="option.highlight" @click="choose">
    <component v-if="props.custom" :is="() => props.custom?.(props.item)" />
    <template v-else>
      <component :is="props.item.icon as never" v-if="props.item.icon" class="size-4 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
      <span class="min-w-0 flex-1 truncate text-body-medium text-text-primary">{{ props.item.label }}</span>
      <span v-if="props.item.description" class="max-w-[45%] shrink-0 truncate text-body-2-regular text-text-tertiary">
        {{ props.item.description }}
      </span>
    </template>
  </div>
</template>
