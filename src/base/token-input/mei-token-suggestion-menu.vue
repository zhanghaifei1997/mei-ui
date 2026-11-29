<script lang="ts">
/**
 * Ported from BoardUI `components/base/token-input/token-input.tsx` (`SuggestionMenu`, MIT).
 * Internal: the menu a trigger opens, anchored under the trigger character so
 * it stays put while the query grows. A press in it must not take focus or
 * the caret from the field.
 */
export interface TokenSuggestionMenuProps {
  open: boolean;
  trigger?: TokenTrigger;
  loaded: Loaded;
  /** Id of the list, for the field's `aria-controls`. */
  listId: string;
  /** The list navigation the field drives; rows highlight themselves through it. */
  list: ListNavigation;
  menuClassName?: string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, watch } from 'vue';
import type { TokenSuggestion, TokenTrigger } from './token-input-engine';
import type { Loaded } from './use-suggestions';
import MeiFloatingPanel from '@/aria/floating/mei-floating-panel.vue';
import MeiScrollFade from '@/foundations/scroll-fade/mei-scroll-fade.vue';
import { useScrollFade } from '@/foundations/scroll-fade/use-scroll-fade';
import { useDirection } from '@/foundations/direction/direction';
import { MENU_POPOVER_COMPACT, MENU_POPOVER_SURFACE } from '@/base/dropdown/menu-styles';
import { cx } from '@/utils/cx';
import type { ListNavigation } from '@/aria/listbox/list-navigation';
import MeiTokenSuggestionRow from './mei-token-suggestion-row.vue';
import { provideSuggestionList } from './suggestion-list-context';

defineOptions({ name: 'MeiTokenSuggestionMenu' });

const props = defineProps<TokenSuggestionMenuProps>();
const emit = defineEmits<{ choose: [item: TokenSuggestion]; dismiss: [] }>();

provideSuggestionList(props.list);

const direction = useDirection();
const fade = useScrollFade();

// After the rows re-render, the highlight falls back to another row if its own went away
watch(
  () => props.loaded.items,
  async () => {
    await nextTick();
    props.list.settle();
  },
);

const listClasses =
  'flex max-h-72 min-h-0 flex-col gap-0.5 overflow-y-auto overscroll-contain outline-none [scrollbar-width:thin]';
const panelClasses = computed(() =>
  cx(MENU_POPOVER_SURFACE, MENU_POPOVER_COMPACT, 'flex w-72 flex-col overflow-hidden', props.menuClassName),
);
const customRow = computed(() => props.trigger?.renderItem);
const emptyText = computed(() => {
  if (props.loaded.loading) return '搜索中…';
  return props.trigger?.emptyState ?? '';
});
</script>

<template>
  <MeiFloatingPanel :open="props.open" placement="bottom start" :offset="6" :exit-ms="150" :class="panelClasses" @dismiss="emit('dismiss')">
    <div :dir="direction" class="relative flex min-h-0 flex-col" @mousedown.prevent>
      <div v-if="props.trigger?.title" aria-hidden="true" class="shrink-0 px-2 pt-1 pb-1 text-body-2-medium text-text-tertiary">
        {{ props.trigger.title }}
      </div>
      <div class="relative flex min-h-0 flex-col">
        <div
          role="menu"
          :id="props.listId"
          :aria-label="props.trigger?.title ?? '建议'"
          :aria-busy="props.loaded.loading || undefined"
          :class="listClasses"
          @scroll="fade.onScroll"
        >
          <MeiTokenSuggestionRow
            v-for="item in props.loaded.items"
            :key="item.id"
            :item="item"
            :custom="customRow"
            @choose="emit('choose', $event)"
          />
          <div v-if="props.loaded.items.length === 0" class="px-2 py-1.5 text-body-2-regular text-text-tertiary">{{ emptyText }}</div>
        </div>
        <MeiScrollFade :progress="fade.progress.value" />
      </div>
    </div>
  </MeiFloatingPanel>
</template>
