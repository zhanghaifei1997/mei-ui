<script lang="ts">
/**
 * Ported from BoardUI `components/base/breadcrumb/breadcrumb.tsx` (MIT).
 * Figma source: Board UI → dashboard 1 breadcrumb (node 3731:3011).
 *
 * Trail of ancestor pages separated by chevrons.
 *   item      Caption 1/Medium, text/tertiary, gap 6 (icon/avatar ↔ label)
 *   hover     interactive items darken to text/secondary with a soft
 *             background/primary/hover pill
 *   current   aria-current="page", neutral/700, not interactive
 *   separator ChevronRightSmall, text/tertiary, gap 10 between items
 *
 * Compose MeiBreadcrumbItems inside; separators are inserted automatically.
 *
 *   <MeiBreadcrumb>
 *     <MeiBreadcrumbItem href="/">Home</MeiBreadcrumbItem>
 *     <MeiBreadcrumbItem current>Profile</MeiBreadcrumbItem>
 *   </MeiBreadcrumb>
 */
export interface BreadcrumbProps {
  /** Names the trail for screen readers. Default "Breadcrumb". */
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { cx } from '@/utils/cx';
import { slotVNodes } from '@/utils/vnode';
import { ChevronRightSmall } from '@/foundations/icons/chevrons';

defineOptions({ name: 'MeiBreadcrumb', inheritAttrs: false });

const props = withDefaults(defineProps<BreadcrumbProps>(), { ariaLabel: '面包屑' });
const attrs = useAttrs();
const slots = defineSlots<{ default?: () => unknown }>();

const items = computed(() => slotVNodes(slots.default));

const classes = computed(() =>
  cx('flex w-full items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', attrs.class as string | undefined),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <nav v-bind="restAttrs" :aria-label="props.ariaLabel" :class="classes">
    <ol class="flex items-center gap-2.5 px-1">
      <template v-for="(item, index) in items" :key="item.key ?? index">
        <ChevronRightSmall v-if="index > 0" class="size-3 shrink-0 text-text-tertiary" aria-hidden="true" />
        <component :is="item" />
      </template>
    </ol>
  </nav>
</template>
