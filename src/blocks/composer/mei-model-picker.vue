<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used. It matches the
 * documented API and the rendered look of BoardUI Pro's ModelPicker.
 *
 * The button in a composer that names the model answering, and the popover it
 * opens: a rail of providers across the top, the chosen provider's models
 * under it, and the effort row at the bottom — how long the model thinks,
 * from Low to Max — which unfolds into its own list.
 *
 * Quick search: the hint in the panel's title (or ⌘K / Ctrl K while the panel
 * is open) turns the title into a field that filters every provider's lineup
 * at once; each match is tagged with its provider, and picking one lands on
 * that provider's lineup. Escape returns to the title.
 *
 *   <MeiModelPicker v-model="model" v-model:effort="effort" />
 *   <MeiModelPicker :providers="providers" :model="model" :effort="3" @change="setModel" @effort-change="setEffort" />
 */
import type { ComposerEffort, ModelProvider, ModelProviderModel } from './composer-types';

export interface ModelPickerProps {
  /** The catalogue. Default MeiUI's starter catalogue. */
  providers?: ModelProvider[];
  /** The chosen model (`v-model:model`). */
  model?: string;
  /** Vue spelling of the chosen model (`v-model`). */
  modelValue?: string;
  defaultModel?: string;
  /** 0 Low … 5 Max. Default 2 (High). */
  effort?: number;
  defaultEffort?: number;
  /** `false` hides the effort row: the model alone is chosen. Default true. */
  showEffort?: boolean;
  /** Accessible name of the button. Default "模型：<model>". */
  ariaLabel?: string;
  labels?: ModelPickerLabels;
}

export interface ModelPickerLabels {
  model?: string;
  effort?: string;
  /** The provider row's accessible name. */
  providers?: string;
  /** The quick-search field's placeholder and accessible name. Default "搜索模型". */
  search?: string;
  /** The quick-search hint's accessible name. Default "快速搜索". */
  quickSearch?: string;
  /** Shown when the field matches no model. Default "没有匹配的模型". */
  noResults?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useAttrs, watch } from 'vue';
import MeiKbd from '@/base/badges/mei-kbd.vue';
import MeiDropdown from '@/base/dropdown/mei-dropdown.vue';
import MeiDropdownDivider from '@/base/dropdown/mei-dropdown-divider.vue';
import MeiDropdownItem from '@/base/dropdown/mei-dropdown-item.vue';
import MeiDropdownPopover from '@/base/dropdown/mei-dropdown-popover.vue';
import MeiDropdownTrigger from '@/base/dropdown/mei-dropdown-trigger.vue';
import { useControllable } from '@/aria/controllable';
import { RiCheckLine, RiCloseLine, RiSearchLine } from '@/icons/generated/index';
import { EFFORT_LEVELS, MODEL_PROVIDERS, resolveModel, shortModelId } from './composer-types';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiModelPicker', inheritAttrs: false });

const props = withDefaults(defineProps<ModelPickerProps>(), {
  providers: () => MODEL_PROVIDERS,
  model: undefined,
  modelValue: undefined,
  defaultModel: 'openai/gpt-5-mini',
  effort: undefined,
  defaultEffort: 2,
  showEffort: true,
  ariaLabel: undefined,
  labels: undefined,
});
const emit = defineEmits<{
  'update:model': [model: string];
  change: [model: string];
  'update:modelValue': [model: string];
  'update:effort': [effort: number];
  effortChange: [effort: number];
}>();
const attrs = useAttrs();

// Either spelling of the v-model counts as controlled
const model = useControllable(
  () => props.model ?? props.modelValue,
  () => props.defaultModel,
  (value) => {
    emit('update:model', value);
    emit('change', value);
    emit('update:modelValue', value);
  },
);
const clampEffort = (value: number) => Math.max(0, Math.min(EFFORT_LEVELS.length - 1, Math.round(value)));
const effort = useControllable(
  () => props.effort,
  () => props.defaultEffort,
  (value) => {
    emit('update:effort', value);
    emit('effortChange', value);
  },
);

/** How each effort level reads on screen; the levels themselves stay as their ids. */
const EFFORT_LABELS: Record<ComposerEffort, string> = {
  Low: '低',
  Medium: '中',
  High: '高',
  'Extra high': '极高', // check-copy:ignore — the level's id, a key not copy
  Max: '最高',
  Extended: '超长',
};

const resolved = computed(() => resolveModel(props.providers, model.value));
const modelName = computed(() => resolved.value?.model.name ?? shortModelId(model.value));

/* ------------------------------------------------------- the popover */

const open = ref(false);
/** The provider whose models are listed: the chosen model's, until another is picked. */
const rail = ref<string | null>(null);
const activeProvider = computed(
  () => props.providers.find((provider) => provider.id === (rail.value ?? resolved.value?.provider.id)) ?? props.providers[0],
);
const listed = computed(() => activeProvider.value?.models ?? []);
/** Unfolded effort list, in place of the model list. */
const effortOpen = ref(false);

/* ---------------------------------------------------- quick search */

/** The title has turned into a field that filters every provider's lineup. */
const searching = ref(false);
const query = ref('');
const searchInput = ref<HTMLInputElement | null>(null);
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform ?? navigator.userAgent);
const shortcut = computed(() => (isMac ? '⌘' : 'Ctrl') + ' K');
const searchLabel = computed(() => props.labels?.search ?? '搜索模型');
const quickSearchLabel = computed(() => props.labels?.quickSearch ?? '快速搜索');

interface Match {
  provider: ModelProvider;
  entry: ModelProviderModel;
}
/** Every model in the catalogue, in catalogue order, narrowed by model name, model id or provider name. */
const matches = computed<Match[]>(() => {
  const needle = query.value.trim().toLowerCase();
  return props.providers.flatMap((provider) =>
    provider.models
      .filter((entry) => !needle || [entry.name, entry.id, provider.name].some((text) => text.toLowerCase().includes(needle)))
      .map((entry) => ({ provider, entry })),
  );
});

const hintButton = ref<HTMLButtonElement | null>(null);
/** The field is inside a panel that mounts after it opens: focus it as soon as it is there (a second at most). */
const focusSearch = () => {
  let frames = 0;
  const step = () => {
    frames += 1;
    if (searchInput.value) searchInput.value.focus();
    else if (frames < 60) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
const startSearch = () => {
  effortOpen.value = false;
  searching.value = true;
  focusSearch();
};
/** `restoreFocus` hands focus back to the hint, as when the field is left from the keyboard. */
const stopSearch = (restoreFocus = false) => {
  searching.value = false;
  query.value = '';
  if (restoreFocus) requestAnimationFrame(() => hintButton.value?.focus());
};

/** ⌘K / Ctrl K while the panel is open toggles between the title and the field. */
const onPanelKeydown = (event: KeyboardEvent) => {
  if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
  event.preventDefault();
  if (searching.value) stopSearch(true);
  else startSearch();
};
/** ⌘K / Ctrl K on the button itself opens the panel straight into the field. */
const onTriggerKeydown = (event: KeyboardEvent) => {
  if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
  event.preventDefault();
  if (open.value) return;
  // The panel resets to its title when it opens; this says the field is what it opens on
  searchOnOpen.value = true;
  open.value = true;
};

// Every time the popover opens it starts on the chosen model's provider, models first —
// unless ⌘K on the button asked for the field
const searchOnOpen = ref(false);
watch(open, (value) => {
  if (!value) return;
  rail.value = null;
  effortOpen.value = false;
  if (searchOnOpen.value) {
    searchOnOpen.value = false;
    startSearch();
  } else {
    searching.value = false;
    query.value = '';
  }
});

const pick = (id: string) => {
  model.value = id;
  open.value = false;
};
const pickSearched = (match: Match) => {
  // Lands on the chosen model's provider: its lineup is what the panel shows next
  rail.value = match.provider.id;
  pick(match.entry.id);
};
const setEffort = (index: number) => {
  effort.value = index;
  effortOpen.value = false;
};

/** A provider's mark: its logo when it has one, otherwise its initial. */
const markOf = (provider: ModelProvider) => provider.logo;
const initialOf = (provider: ModelProvider) => provider.name.trim().charAt(0).toUpperCase();

const triggerLabel = computed(() => props.ariaLabel ?? `${props.labels?.model ?? '模型'}：${modelName.value}`);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <MeiDropdown v-model:is-open="open">
    <MeiDropdownTrigger
      v-bind="restAttrs"
      :aria-label="triggerLabel"
      @keydown="onTriggerKeydown"
      :class="
        cx(
          'inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-xl py-1.5 pr-1 pl-2 outline-none transition-colors duration-150 hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring',
          attrs.class as string | undefined,
        )
      "
    >
      <span class="max-w-[10rem] truncate px-0.5 text-body-medium whitespace-nowrap text-foreground-icon-secondary" :title="modelName">{{ modelName }}</span>
      <svg class="size-[18px] shrink-0 text-foreground-icon-secondary" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M7 9.5L12 14.5L17 9.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </MeiDropdownTrigger>

    <MeiDropdownPopover
      :aria-label="props.labels?.model ?? '模型'"
      placement="top start"
      panel-class-name="w-[272px] p-2"
      dialog-class-name="gap-1.5"
    >
      <div class="flex flex-col gap-1.5" @keydown="onPanelKeydown">
        <!-- Title: the model label with the quick-search hint, or the field it turns into -->
        <div v-if="searching" class="flex items-center gap-2 rounded-2lg bg-background-secondary-default py-1.5 pr-1.5 pl-2">
          <RiSearchLine class="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden="true" />
          <input
            ref="searchInput"
            v-model="query"
            type="text"
            :aria-label="searchLabel"
            :placeholder="searchLabel"
            class="min-w-0 flex-1 bg-transparent text-body-medium text-text-primary outline-none placeholder:text-text-placeholder"
            @keydown.esc.stop.prevent="stopSearch(true)"
          />
          <button
            type="button"
            aria-label="关闭搜索"
            class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-icon-secondary outline-none transition-colors hover:bg-background-primary-hover hover:text-foreground-icon-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            @click="stopSearch(true)"
          >
            <RiCloseLine class="size-4" aria-hidden="true" />
          </button>
        </div>
        <div v-else class="flex items-center justify-between gap-2 px-2 pt-0.5 pb-0.5">
          <span class="text-caption-1-semibold tracking-wide text-text-tertiary">{{ props.labels?.model ?? '模型' }}</span>
          <button
            ref="hintButton"
            type="button"
            :aria-label="quickSearchLabel"
            :title="quickSearchLabel"
            class="flex cursor-pointer items-center gap-1 rounded-md px-1 py-0.5 outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            @click="startSearch"
          >
            <RiSearchLine class="size-3.5 text-foreground-icon-tertiary" aria-hidden="true" />
            <MeiKbd>{{ shortcut }}</MeiKbd>
          </button>
        </div>

        <template v-if="searching">
          <!-- Every lineup at once; each row says which provider it belongs to -->
          <div class="max-h-[300px] overflow-y-auto">
            <MeiDropdownItem
              v-for="match in matches"
              :key="match.entry.id"
              :selected="match.entry.id === model"
              class="px-2 py-1.5"
              @select="pickSearched(match)"
            >
              <span class="min-w-0 flex-1 truncate text-body-medium whitespace-nowrap text-text-primary">{{ match.entry.name }}</span>
              <span class="shrink-0 text-caption-1-regular text-text-tertiary">{{ match.provider.name }}</span>
              <RiCheckLine v-if="match.entry.id === model" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
            </MeiDropdownItem>
            <p v-if="matches.length === 0" class="px-2 py-6 text-center text-body-regular text-text-tertiary">
              {{ props.labels?.noResults ?? '没有匹配的模型' }}
            </p>
          </div>
        </template>

        <template v-else>
          <!-- Provider rail -->
          <div role="tablist" :aria-label="props.labels?.providers ?? '供应商'" class="flex items-center gap-1 overflow-x-auto px-0.5 pt-0.5 pb-0.5 [scrollbar-width:none]">
            <button
              v-for="provider in props.providers"
              :key="provider.id"
              type="button"
              role="tab"
              :aria-selected="provider.id === activeProvider?.id"
              :title="provider.name"
              :aria-label="provider.name"
              class="flex size-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full text-caption-1-medium outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              :class="provider.id === activeProvider?.id ? 'bg-background-primary-active text-foreground-icon-primary' : 'text-foreground-icon-secondary'"
              @click="rail = provider.id; effortOpen = false"
            >
              <img v-if="typeof markOf(provider) === 'string'" :src="markOf(provider) as string" alt="" class="size-4 object-contain" />
              <component :is="markOf(provider)" v-else-if="markOf(provider)" class="size-4" aria-hidden="true" />
              <template v-else>{{ initialOf(provider) }}</template>
            </button>
          </div>

          <!-- Effort unfolded takes the list's place -->
          <template v-if="effortOpen">
            <MeiDropdownItem v-for="(level, index) in EFFORT_LEVELS" :key="level" :selected="index === effort" class="px-2 py-1.5" @select="setEffort(index)">
              <span class="flex-1 text-body-medium whitespace-nowrap text-text-primary">{{ EFFORT_LABELS[level] }}</span>
              <!-- Dots for how much thought a level is: one more per step -->
              <span class="flex shrink-0 items-center gap-0.5" aria-hidden="true">
                <span v-for="dot in EFFORT_LEVELS.length" :key="dot" class="size-1 rounded-full" :class="dot <= index + 1 ? 'bg-accent-500' : 'bg-background-primary-active'" />
              </span>
              <RiCheckLine v-if="index === effort" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
            </MeiDropdownItem>
          </template>

          <template v-else>
            <div class="max-h-[264px] overflow-y-auto">
              <MeiDropdownItem v-for="entry in listed" :key="entry.id" :selected="entry.id === model" class="px-2 py-1.5" @select="pick(entry.id)">
                <span class="min-w-0 flex-1 truncate text-body-medium whitespace-nowrap text-text-primary">{{ entry.name }}</span>
                <span v-if="props.providers.length > 1" class="shrink-0 text-caption-1-regular text-text-tertiary">{{ activeProvider?.name }}</span>
                <RiCheckLine v-if="entry.id === model" class="size-4 shrink-0 text-foreground-icon-primary" aria-hidden="true" />
              </MeiDropdownItem>
            </div>

            <template v-if="props.showEffort">
              <MeiDropdownDivider />

              <!-- The effort row -->
              <button
                type="button"
                :aria-expanded="effortOpen"
                class="flex w-full cursor-pointer items-center gap-2 rounded-2lg px-2 py-1.5 text-start outline-none transition-colors hover:bg-background-primary-hover focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                @click="effortOpen = true"
              >
                <span class="flex-1 text-body-medium whitespace-nowrap text-text-secondary">{{ props.labels?.effort ?? '思考强度' }}</span>
                <span class="text-body-medium text-text-primary">{{ EFFORT_LABELS[EFFORT_LEVELS[effort] ?? EFFORT_LEVELS[0]!] }}</span>
                <svg class="size-4 shrink-0 text-foreground-icon-tertiary" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M9.5 7L14.5 12L9.5 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
            </template>
          </template>
        </template>
      </div>
    </MeiDropdownPopover>
  </MeiDropdown>
</template>
