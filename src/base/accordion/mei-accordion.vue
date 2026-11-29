<script lang="ts">
/**
 * Ported from BoardUI `components/base/accordion/accordion.tsx` (`Accordion`, MIT).
 *
 * Accordion — stacked sections that expand in place: FAQs, settings groups,
 * order details. Each item's header is a real button with aria-expanded, and
 * a collapsed panel is `hidden="until-found"`: find-in-page still reaches its
 * text and opens it.
 *
 *   <MeiAccordion default-expanded-keys="['billing']">
 *     <MeiAccordionItem id="billing" title="How does billing work?">…</MeiAccordionItem>
 *     <MeiAccordionItem id="seats" title="Can I add seats later?">…</MeiAccordionItem>
 *   </MeiAccordion>
 *
 * The group owns the expansion state: `expandedKeys` (or `v-model`) is the
 * controlled set of open ids, `onExpandedChange` reports every change. Without
 * `allowsMultipleExpanded`, opening an item closes the others.
 *
 * Variants: `divided` (hairlines between rows), `contained` (the landing
 * FAQ's tray of cards), and `separated` (one bordered card per item).
 */
export interface AccordionProps {
  /** Controlled expanded ids. Pass a new Set / array on every change. */
  expandedKeys?: Iterable<AccordionKey>;
  /** Alias of `expandedKeys` for `v-model`. */
  modelValue?: Iterable<AccordionKey>;
  defaultExpandedKeys?: Iterable<AccordionKey>;
  onExpandedChange?: (keys: Set<AccordionKey>) => void;
  /** Let several items stay open at once. */
  allowsMultipleExpanded?: boolean;
  /** Disable every item. */
  isDisabled?: boolean;
  variant?: AccordionVariant;
  /** `chevron` flips to point up; `plus` turns into a close. Default `chevron`. */
  indicator?: AccordionIndicator;
}
</script>

<script setup lang="ts">
import { computed, toRef, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { useControllable } from '@/aria/controllable';
import { provideAccordionGroup, type AccordionKey } from './accordion-context';
import { ACCORDION_DEFAULTS, accordionStyles, type AccordionIndicator, type AccordionVariant } from './accordion-styles';

defineOptions({ name: 'MeiAccordion', inheritAttrs: false });

const props = withDefaults(defineProps<AccordionProps>(), ACCORDION_DEFAULTS);
const emit = defineEmits<{
  'update:expandedKeys': [keys: Set<AccordionKey>];
  'update:modelValue': [keys: Set<AccordionKey>];
}>();
const attrs = useAttrs();

const toSet = (keys: Iterable<AccordionKey> | undefined) => (keys === undefined ? undefined : new Set<AccordionKey>(keys));

const expandedKeys = useControllable<Set<AccordionKey>>(
  () => toSet(props.expandedKeys) ?? toSet(props.modelValue),
  () => toSet(props.defaultExpandedKeys) ?? new Set<AccordionKey>(),
  (keys) => {
    props.onExpandedChange?.(keys);
    emit('update:expandedKeys', keys);
    emit('update:modelValue', keys);
  },
);

// React Aria's toggle selection: a single-expand group swaps the open item for the new one
const toggle = (key: AccordionKey) => {
  const next = new Set(expandedKeys.value);
  if (next.has(key)) next.delete(key);
  else {
    if (!props.allowsMultipleExpanded) next.clear();
    next.add(key);
  }
  expandedKeys.value = next;
};

provideAccordionGroup({
  variant: toRef(props, 'variant'),
  indicator: toRef(props, 'indicator'),
  isDisabled: computed(() => props.isDisabled),
  isExpanded: (key) => expandedKeys.value.has(key),
  toggle,
});

const classes = computed(() => cx(accordionStyles.group[props.variant], attrs.class as string | undefined));
// Everything except `class` falls through to the group element: `aria-label`, `data-*`
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-bind="restAttrs" :class="classes"><slot /></div>
</template>
