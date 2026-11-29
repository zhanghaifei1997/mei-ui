<script lang="ts">
/**
 * Ported from BoardUI `components/application/app-shell/components-catalog.tsx` (`ComponentsCatalog`,
 * `CatalogCard`, `Tag`, MIT). Upstream's index also renders live previews inside the cards and
 * frames the site's embed routes; those need the docs site's preview modules, so the MeiUI page
 * lists every entry as a card that opens wherever the host sends it.
 *
 *   <MeiStarterCatalog v-model="tier" :href-for="(entry) => `#/${slugOf(entry)}`" />
 *
 * `tier` narrows every section to one tier; `MeiCatalogTierFilter` is the control for it.
 */
import type { CatalogEntry, CatalogFilter, CatalogSection } from './starter-catalog';

export interface StarterCatalogProps {
  /** Controlled filter (`v-model`). Default "all". */
  modelValue?: CatalogFilter;
  defaultValue?: CatalogFilter;
  /** Where a card leads. Default the entry's own `/components/<slug>` path. */
  hrefFor?: (entry: CatalogEntry) => string;
  /** Open cards in a new tab, as the starter does when linking out to the docs. */
  external?: boolean;
  /** Override the sections; default `CATALOG_SECTIONS`. */
  sections?: CatalogSection[];
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { useControllable } from '@/aria/controllable';
import { RiArrowRightLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import { CATALOG_SECTIONS } from './starter-catalog';

defineOptions({ name: 'MeiStarterCatalog', inheritAttrs: false });

const props = withDefaults(defineProps<StarterCatalogProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  hrefFor: (entry: CatalogEntry) => entry.href,
  external: false,
  sections: () => CATALOG_SECTIONS,
});
const emit = defineEmits<{ 'update:modelValue': [filter: CatalogFilter]; change: [filter: CatalogFilter] }>();
const attrs = useAttrs();
// `class` 经 cx() 合并；其余属性原样落到根元素
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const tier = useControllable<CatalogFilter>(
  () => props.modelValue,
  () => 'all',
  (value) => {
    emit('update:modelValue', value);
    emit('change', value);
  },
);

const shipped = computed(() => props.sections.flatMap((section) => section.entries).filter((entry) => entry.status === 'shipped'));
const ported = computed(() => shipped.value.filter((entry) => entry.tier === 'free').length);
const sections = computed(() =>
  props.sections
    .map((section) => ({ ...section, entries: section.entries.filter((entry) => tier.value === 'all' || entry.tier === tier.value) }))
    .filter((section) => section.entries.length > 0),
);

/** The docs index's small tags, as they are drawn on the site */
const TAG = 'inline-flex items-center rounded-sm px-1 py-px text-[10px] leading-4 font-semibold tracking-wide';
</script>

<template>
  <div v-bind="restAttrs" :class="cx('flex w-full flex-col gap-10', attrs.class as string | undefined)">
    <p class="max-w-2xl text-body-regular text-text-secondary">
      MeiUI 的全部组件、区块、图表和模板都在这里，共 {{ shipped.length }} 个。其中 {{ ported }}
      个移植自 BoardUI 免费层的源码，其余是 MeiUI 对 BoardUI Pro 的原创实现。每张卡片都会打开对应的页面。
    </p>

    <section v-for="section in sections" :id="section.title.toLowerCase()" :key="section.title" class="flex flex-col gap-4">
      <div class="flex items-baseline gap-2">
        <h2 class="text-title-2-medium text-text-primary">{{ section.title }}</h2>
        <span class="text-body-medium text-text-tertiary">{{ section.entries.length }}</span>
        <span class="hidden text-body-regular text-text-tertiary sm:inline">{{ section.blurb }}</span>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <template v-for="entry in section.entries" :key="entry.name">
          <!-- Not shipped yet -->
          <div v-if="entry.status !== 'shipped'" class="flex flex-col gap-1 rounded-2lg border border-dashed border-border-button-default p-4">
            <div class="flex items-center gap-2">
              <span class="text-body-medium text-text-tertiary">{{ entry.name }}</span>
              <span :class="cx(TAG, 'bg-background-tertiary-default text-text-secondary')">即将推出</span>
            </div>
            <span class="text-body-regular text-text-tertiary">{{ entry.description }}</span>
          </div>

          <a
            v-else
            :href="props.hrefFor(entry)"
            :target="props.external ? '_blank' : undefined"
            :rel="props.external ? 'noreferrer' : undefined"
            class="group relative flex flex-col gap-1 rounded-2lg border border-border-button-default bg-background-primary-default p-4 transition-[background-color,box-shadow] duration-150 ease outline-none hover:bg-background-primary-hover hover:shadow-xs focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-offset-2"
          >
            <div class="flex items-center gap-2">
              <component :is="entry.icon" v-if="entry.icon" class="size-[18px] shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
              <span class="text-body-medium text-text-primary">{{ entry.name }}</span>
              <span v-if="entry.isNew" :class="cx(TAG, 'bg-badge-new-background text-badge-new-text')">新增</span>
              <span v-if="entry.tier === 'pro'" :class="cx(TAG, 'bg-background-tertiary-default text-text-secondary')">原创</span>
            </div>
            <span class="text-body-regular text-text-secondary">{{ entry.description }}</span>
            <RiArrowRightLine aria-hidden="true" class="absolute top-4 end-4 size-4 -translate-x-1 text-foreground-icon-secondary opacity-0 transition-[opacity,translate] duration-150 ease group-hover:translate-x-0 group-hover:opacity-100" />
          </a>
        </template>
      </div>
    </section>
  </div>
</template>
