<script lang="ts">
/**
 * Ported from BoardUI `components/base/accordion/accordion.tsx` (`AccordionItem`, MIT).
 *
 * One section of a MeiAccordion: a heading whose button toggles a panel.
 *
 *   <MeiAccordionItem id="billing" title="How does billing work?">
 *     <p>Plans are billed at the start of each month…</p>
 *   </MeiAccordionItem>
 *   <MeiAccordionItem id="security" icon={RiShieldKeyholeLine} title="Security" description="Two-factor sign-in and sessions" />
 *
 * Motion follows the agent limits card and Tree View: the panel's height
 * eases open over 300ms on cubic-bezier(0.22, 1, 0.36, 1) while its content
 * fades in, drops 4px into place and sharpens from a 4px blur; the indicator
 * turns with it (a chevron flips, a plus turns into a close). The panel's
 * height is its measured content, written to
 * `--disclosure-panel-height`, so this is all CSS. Reduced motion switches
 * every transition off.
 *
 * Inside a MeiAccordion the group decides what is expanded. On its own, an
 * item keeps its own state (`isExpanded` / `onExpandedChange`, `v-model:is-expanded`).
 */
export interface AccordionItemProps {
  /** The item's id: what the group's `expandedKeys` refers to. */
  id: AccordionKey;
  title: string;
  /** Supporting line under the title, e.g. a summary of the settings inside. */
  description?: string;
  /** Remix Icon before the title. */
  icon?: IconComponent;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Standalone use: controlled expansion. */
  isExpanded?: boolean;
  /** Standalone use: expanded on first render. */
  defaultExpanded?: boolean;
  onExpandedChange?: (isExpanded: boolean) => void;
  /** Disable this item. Not set: the group's `isDisabled`. */
  isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useId, watch, type CSSProperties } from 'vue';
import { cx } from '@/utils/cx';
import { useControllable } from '@/aria/controllable';
import { useFocusRing } from '@/aria/focus';
import { RiAddLine, RiArrowDownSLine } from '@/icons/generated/index';
import type { IconComponent } from '@/icons/create-icon';
import { useAccordionGroup, type AccordionKey } from './accordion-context';
import { ACCORDION_EASE, ACCORDION_ITEM_DEFAULTS, accordionStyles, type AccordionVariant } from './accordion-styles';

defineOptions({ name: 'MeiAccordionItem', inheritAttrs: false });

const props = withDefaults(defineProps<AccordionItemProps>(), ACCORDION_ITEM_DEFAULTS);
const emit = defineEmits<{
  'update:isExpanded': [isExpanded: boolean];
  'update:expanded': [isExpanded: boolean];
}>();
const attrs = useAttrs();
const slots = defineSlots<{
  default?: () => unknown;
  title?: () => unknown;
  description?: () => unknown;
}>();

const group = useAccordionGroup();

// An item on its own keeps its own expansion state
const ownExpanded = useControllable<boolean>(
  () => props.isExpanded,
  () => props.defaultExpanded ?? false,
  (isExpanded) => {
    props.onExpandedChange?.(isExpanded);
    emit('update:isExpanded', isExpanded);
    emit('update:expanded', isExpanded);
  },
);

const key = computed<AccordionKey>(() => props.id);
const isExpanded = computed({
  get: () => (group ? group.isExpanded(key.value) : ownExpanded.value),
  set: (next) => {
    if (group) {
      if (next !== isExpanded.value) group.toggle(key.value);
    } else {
      ownExpanded.value = next;
    }
  },
});
const isDisabled = computed(() => props.isDisabled ?? group?.isDisabled.value ?? false);
const variant = computed<AccordionVariant>(() => group?.variant.value ?? 'divided');
const indicator = computed(() => group?.indicator.value ?? 'chevron');
const hasDescription = computed(() => Boolean(props.description) || Boolean(slots.description));

const triggerId = useId();
const panelId = useId();

/* ------------------------------------------------------------------ panel height */

const trigger = shallowRef<HTMLButtonElement | null>(null);
const panel = shallowRef<HTMLElement | null>(null);
const content = shallowRef<HTMLElement | null>(null);
const { isFocusVisible } = useFocusRing(trigger, { within: false });

/** The content's last measured height in px; undefined until the first measurement. */
const measured = ref<number | undefined>(undefined);
/** While revealing: the panel stays at 0px for one layout, so the height transition has a start. */
const revealing = ref(false);
/** The panel carries `hidden="until-found"` once it is collapsed and its exit transition is over. */
const hiddenUntilFound = ref(!isExpanded.value);
// A panel that starts open shows at its natural height: no entrance on first paint
const initiallyExpanded = isExpanded.value;

const panelStyle = computed<CSSProperties>(() => ({
  // The stylesheet reads the namespaced variable (the `h-(--disclosure-panel-height)` class)
  '--mei-disclosure-panel-height': !isExpanded.value || revealing.value
    ? '0px'
    : measured.value === undefined
      ? initiallyExpanded
        ? 'auto'
        : '0px'
      : `${measured.value}px`,
}));

const measure = () => {
  const element = content.value;
  // Layout height in CSS px, unlike a bounding rect unaffected by a scaled ancestor
  if (element) measured.value = element.scrollHeight;
};

let hideTimer: ReturnType<typeof setTimeout> | undefined;
const hide = () => {
  clearTimeout(hideTimer);
  if (!isExpanded.value) hiddenUntilFound.value = true;
};

watch(
  isExpanded,
  async (expanded) => {
    clearTimeout(hideTimer);
    if (expanded) {
      hiddenUntilFound.value = false;
      revealing.value = true;
      await nextTick();
      measure();
      revealing.value = false;
      return;
    }
    // Collapsing: `hidden="until-found"` waits for the height transition, so the
    // content can fade out on the way; without a transition (reduced motion) it hides at once
    await nextTick();
    if (isExpanded.value || !panel.value) return;
    const durations = getComputedStyle(panel.value).transitionDuration.split(',').map((value) => (parseFloat(value) || 0) * 1000);
    const duration = Math.max(...durations);
    if (duration > 0) hideTimer = setTimeout(hide, duration + 80);
    else hide();
  },
  { flush: 'sync' },
);

const onTransitionEnd = (event: TransitionEvent) => {
  if (event.target === panel.value && event.propertyName === 'height') hide();
};

// Find-in-page reaching collapsed text reveals it (hidden="until-found"); open the item with it.
// Vue's DOM typings do not list the event, so it is attached by hand.
const onBeforeMatch = () => {
  isExpanded.value = true;
};

let observer: ResizeObserver | undefined;
onMounted(() => {
  panel.value?.addEventListener('beforematch', onBeforeMatch);
  // A panel that starts open has not been measured yet
  if (isExpanded.value) measure();
  if (typeof ResizeObserver === 'undefined') return;
  observer = new ResizeObserver(() => {
    // Content under `hidden="until-found"` is not laid out (it would measure 0); its last height stays valid
    if (hiddenUntilFound.value) return;
    measure();
  });
  if (content.value) observer.observe(content.value);
});
onBeforeUnmount(() => {
  clearTimeout(hideTimer);
  panel.value?.removeEventListener('beforematch', onBeforeMatch);
  observer?.disconnect();
});

/* --------------------------------------------------------------------- classes */

const classes = computed(() =>
  cx(
    'group/item data-[disabled]:opacity-50',
    accordionStyles.item[variant.value],
    attrs.class as string | undefined,
  ),
);
const triggerClasses = computed(() =>
  cx(
    'group/trigger flex w-full cursor-pointer items-center gap-3 text-start outline-none',
    'disabled:cursor-not-allowed',
    isFocusVisible.value && 'ring-2 ring-border-focus-ring ring-inset',
    accordionStyles.trigger[variant.value],
  ),
);
const indicatorIcon = computed(() => (indicator.value === 'plus' ? RiAddLine : RiArrowDownSLine));
const indicatorClasses = computed(() =>
  cx(
    'size-5 shrink-0 text-foreground-icon-tertiary transition-[rotate,color] duration-300 motion-reduce:transition-none',
    ACCORDION_EASE,
    'group-hover/trigger:text-foreground-icon-secondary group-data-[expanded]/item:text-foreground-icon-primary',
    indicator.value === 'plus' ? 'group-data-[expanded]/item:rotate-45' : 'group-data-[expanded]/item:rotate-180',
  ),
);
const panelClasses = cx(
  'h-(--disclosure-panel-height) overflow-clip transition-[height] duration-300 motion-reduce:transition-none',
  ACCORDION_EASE,
);
const contentClasses = computed(() =>
  cx(
    'text-body-regular text-text-secondary',
    'opacity-0 transition-[opacity,translate,filter] duration-300 motion-reduce:transition-none',
    'motion-safe:-translate-y-1 motion-safe:blur-[4px]',
    'group-data-[expanded]/item:translate-y-0 group-data-[expanded]/item:opacity-100 group-data-[expanded]/item:blur-[0px]',
    ACCORDION_EASE,
    accordionStyles.content[variant.value],
  ),
);
const headingTag = computed(() => `h${props.headingLevel}`);

// Everything except `class` falls through to the item element
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <div v-bind="restAttrs" :class="classes" :data-expanded="isExpanded || undefined" :data-disabled="isDisabled || undefined">
    <component :is="headingTag" class="flex">
      <button
        :id="triggerId"
        ref="trigger"
        type="button"
        :class="triggerClasses"
        :aria-expanded="isExpanded"
        :aria-controls="panelId"
        :disabled="isDisabled || undefined"
        @click="isExpanded = !isExpanded"
      >
        <component :is="props.icon" v-if="props.icon" class="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
        <span class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="text-headline-medium text-text-primary"><slot name="title">{{ props.title }}</slot></span>
          <span v-if="hasDescription" class="text-body-regular text-text-secondary"><slot name="description">{{ props.description }}</slot></span>
        </span>
        <component :is="indicatorIcon" aria-hidden="true" :class="indicatorClasses" />
      </button>
    </component>
    <div
      :id="panelId"
      ref="panel"
      role="group"
      :aria-labelledby="triggerId"
      :aria-hidden="!isExpanded"
      :hidden="hiddenUntilFound ? 'until-found' : undefined"
      :class="panelClasses"
      :style="panelStyle"
      @transitionend="onTransitionEnd"
    >
      <div ref="content" :class="contentClasses"><slot /></div>
    </div>
  </div>
</template>
