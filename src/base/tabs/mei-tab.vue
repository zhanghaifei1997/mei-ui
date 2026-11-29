<script lang="ts">
/**
 * Ported from BoardUI `components/base/tabs/tabs.tsx` (`Tab`, MIT).
 *
 * One tab: a label with an optional leading icon and a trailing count badge.
 * Its `value` is what MeiTabs selects and what the matching MeiTabPanel uses.
 *
 *   <MeiTab value="components" :count="48">组件</MeiTab>
 *   <MeiTab value="blocks" :icon="RiLayoutGridLine">区块</MeiTab>
 *
 *   tab     px 10, py 8, gap 10 (label ↔ count), Body 1 (14/20)
 *     active    text color/blue/600, Medium weight
 *     inactive  text/primary, Regular weight
 *   count   radius/sm, px 4, py 1, Caption 1/Medium (12/16)
 *     active    bg color/blue/100, text color/blue/600
 *     inactive  bg black/10 @ 50% opacity, text/primary
 *   icon    optional 16px leading glyph, inherits the label color
 */
export interface TabProps {
  /** The tab's value: what MeiTabs selects and its MeiTabPanel shows. */
  value?: ListKey;
  /** React Aria spelling of `value`. */
  id?: ListKey;
  /** Optional leading icon (16px). Inherits the label color. */
  icon?: IconComponent;
  /** Optional trailing count badge. */
  count?: string | number;
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { TabsTrigger } from 'reka-ui';
import { cx } from '@/utils/cx';
import type { IconComponent } from '@/icons/create-icon';
import type { ListKey } from '@/aria/listbox/list-navigation';
import { useTabs } from './tabs-context';

defineOptions({ name: 'MeiTab', inheritAttrs: false });

const props = withDefaults(defineProps<TabProps>(), { value: undefined, id: undefined, isDisabled: false });
const attrs = useAttrs();
const tabs = useTabs();

const key = computed<ListKey | undefined>(() => props.value ?? props.id);
const isSelected = computed(() => (tabs ? tabs.selected.value === key.value : false));

const classes = computed(() =>
  cx(
    'relative inline-flex cursor-pointer items-center gap-2.5 px-2.5 py-2 whitespace-nowrap',
    'outline-none transition-colors duration-150 ease',
    'focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    props.isDisabled && 'cursor-not-allowed opacity-50',
    attrs.class as string | undefined,
  ),
);
const labelClasses = computed(() =>
  cx('inline-flex items-center gap-1.5', isSelected.value ? 'text-body-medium text-accent-600' : 'text-body-regular text-text-primary'),
);
const countClasses = computed(() =>
  cx(
    'inline-flex items-center justify-center rounded-sm px-1 py-px text-caption-1-medium whitespace-nowrap',
    isSelected.value ? 'bg-tab-count-selected-background text-accent-600' : 'bg-black/10 text-text-primary opacity-50',
  ),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <TabsTrigger v-bind="restAttrs" :value="(key as string | number)" :disabled="props.isDisabled" :class="classes">
    <span :class="labelClasses">
      <component :is="props.icon" v-if="props.icon" class="size-4 shrink-0" aria-hidden="true" />
      <slot />
    </span>
    <span v-if="props.count != null" :class="countClasses">{{ props.count }}</span>
  </TabsTrigger>
</template>
