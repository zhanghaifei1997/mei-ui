<script lang="ts">
/**
 * Ported from BoardUI `components/base/breadcrumb/breadcrumb.tsx` (MIT).
 * One page of the trail: a link when given `href`, otherwise a button (put
 * `@click` on it). `current` marks the active page: not interactive, darker
 * text, `aria-current="page"`.
 *
 *   <MeiBreadcrumbItem href="/">Home</MeiBreadcrumbItem>
 *   <MeiBreadcrumbItem current>Profile</MeiBreadcrumbItem>
 */
export interface BreadcrumbItemProps {
  /** Optional leading icon (16px), inherits the item color. */
  icon?: IconComponent;
  href?: string;
  /** Marks the active page: not interactive, darker text. */
  current?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import type { IconComponent } from '@/icons/create-icon';

defineOptions({ name: 'MeiBreadcrumbItem', inheritAttrs: false });

const props = withDefaults(defineProps<BreadcrumbItemProps>(), { current: false });
const attrs = useAttrs();

// `class` goes through cx(); everything else lands on the interactive element
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const currentClasses = computed(() =>
  cx('flex items-center gap-1.5 text-caption-1-medium whitespace-nowrap text-text-secondary', attrs.class as string | undefined),
);
const interactiveClasses = computed(() =>
  cx(
    '-mx-1 flex items-center gap-1.5 rounded-md px-1 py-0.5 text-caption-1-medium whitespace-nowrap text-text-tertiary',
    'transition-colors duration-150 ease outline-none',
    'hover:bg-background-primary-hover hover:text-text-secondary',
    'focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    !props.href && 'cursor-pointer',
    attrs.class as string | undefined,
  ),
);
</script>

<template>
  <li v-if="props.current" v-bind="restAttrs" aria-current="page" :class="currentClasses">
    <component :is="props.icon" v-if="props.icon" class="size-4 shrink-0" aria-hidden="true" />
    <slot />
  </li>
  <li v-else class="flex items-center">
    <a v-if="props.href" v-bind="restAttrs" :href="props.href" :class="interactiveClasses">
      <component :is="props.icon" v-if="props.icon" class="size-4 shrink-0" aria-hidden="true" />
      <slot />
    </a>
    <button v-else v-bind="{ type: 'button', ...restAttrs }" :class="interactiveClasses">
      <component :is="props.icon" v-if="props.icon" class="size-4 shrink-0" aria-hidden="true" />
      <slot />
    </button>
  </li>
</template>
