<script lang="ts">
/**
 * Ported from BoardUI `components/base/pagination/pagination.tsx` (MIT).
 *
 * Pagination — designed to match the Board UI dashboard style (no dedicated
 * Figma frame yet, so it reuses shipped tokens/components):
 *   - Previous / Next use the secondary small `MeiButton` (same as the Recent
 *     hires card pager) with arrow icons.
 *   - Page numbers are 32×32 (radius/lg) cells. Active cell borrows the
 *     secondary-button surface (white + border/button/default + shadow/xs);
 *     inactive cells are ghost with a secondary-hover background on hover.
 *   - Overflow collapses to leading/trailing dots around a sibling window.
 *
 * Below `COMPACT_WIDTH`, a `ResizeObserver` on the nav switches to a compact
 * layout — icon-only Previous/Next and `siblingCount` clamped to 0 — so the
 * row never overflows a narrow container instead of clipping mid-label.
 *
 * Controlled: pass `page`, `totalPages`, and listen to `@change`.
 */
export interface PaginationProps {
  page: number;
  totalPages: number;
  /** Page numbers shown on each side of the current page. Default 1. */
  siblingCount?: number;
  /** Visible and accessible navigation labels for the application's locale. */
  previousLabel?: string;
  nextLabel?: string;
  /** Names the pager for screen readers. Default "Pagination". */
  ariaLabel?: string;
}

const DOTS = 'dots';

function range(start: number, end: number): number[] {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

export function paginationRange(current: number, total: number, sibling: number): (number | typeof DOTS)[] {
  // first + last + current + 2*sibling + 2 dots
  const totalPageNumbers = sibling * 2 + 5;
  if (totalPageNumbers >= total) return range(1, total);

  const leftSibling = Math.max(current - sibling, 1);
  const rightSibling = Math.min(current + sibling, total);
  const showLeftDots = leftSibling > 2;
  const showRightDots = rightSibling < total - 2;

  if (!showLeftDots && showRightDots) {
    return [...range(1, 3 + 2 * sibling), DOTS, total];
  }
  if (showLeftDots && !showRightDots) {
    return [1, DOTS, ...range(total - (2 + 2 * sibling), total)];
  }
  return [1, DOTS, ...range(leftSibling, rightSibling), DOTS, total];
}

/** Below this nav width, Previous/Next drop their labels and siblingCount
 *  clamps to 0 — the full-label, full-sibling layout starts clipping
 *  somewhere around 380–420px depending on totalPages' digit count. */
export const PAGINATION_COMPACT_WIDTH = 420;
</script>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useAttrs } from 'vue';
import { RiArrowLeftLine, RiArrowRightLine } from '@/icons/generated';
import MeiButton from '@/base/buttons/mei-button.vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiPagination', inheritAttrs: false });

const props = withDefaults(defineProps<PaginationProps>(), {
  siblingCount: 1,
  previousLabel: '上一页',
  nextLabel: '下一页',
  ariaLabel: '分页',
});
const emit = defineEmits<{ change: [page: number] }>();
const attrs = useAttrs();

// No transition on the cells: animating background/shadow/color makes the
// previously-active number visibly fade out ("flicker") on every page change.
const CELL = 'flex size-8 shrink-0 items-center justify-center rounded-lg text-body-medium';

const navRef = ref<HTMLElement | null>(null);
const isCompact = ref(false);
onMounted(() => {
  const el = navRef.value;
  if (!el) return;
  const observer = new ResizeObserver(([entry]) => {
    if (entry) isCompact.value = entry.contentRect.width < PAGINATION_COMPACT_WIDTH;
  });
  observer.observe(el);
  onUnmounted(() => observer.disconnect());
});

const pages = computed(() => paginationRange(props.page, props.totalPages, isCompact.value ? 0 : props.siblingCount));

const request = (page: number) => emit('change', page);
const isActive = (item: number | typeof DOTS) => item === props.page;
const cellClasses = (item: number | typeof DOTS) =>
  cx(
    CELL,
    'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus-ring',
    isActive(item)
      ? 'border border-border-button-default bg-background-primary-default text-text-primary shadow-xs'
      : 'text-text-secondary hover:bg-background-secondary-hover hover:text-text-primary',
  );

const classes = computed(() => cx('flex w-full items-center justify-between gap-2', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <nav v-if="props.totalPages > 1" ref="navRef" v-bind="restAttrs" :aria-label="props.ariaLabel" :class="classes">
    <MeiButton
      variant="secondary"
      size="small"
      :icon-only="isCompact"
      :leading-icon="RiArrowLeftLine"
      :aria-label="isCompact ? props.previousLabel : undefined"
      :disabled="props.page <= 1"
      @click="request(props.page - 1)"
    >
      <template v-if="!isCompact">{{ props.previousLabel }}</template>
    </MeiButton>

    <ul class="flex min-w-0 items-center gap-0.5">
      <template v-for="(item, index) in pages" :key="item === DOTS ? `dots-${index}` : item">
        <li v-if="item === DOTS" aria-hidden="true" :class="cx(CELL, 'text-text-tertiary')">…</li>
        <li v-else>
          <button type="button" :aria-label="`第 ${item} 页`" :aria-current="item === props.page ? 'page' : undefined" :class="cellClasses(item)" @click="request(item)">
            {{ item }}
          </button>
        </li>
      </template>
    </ul>

    <MeiButton
      variant="secondary"
      size="small"
      :icon-only="isCompact"
      :leading-icon="isCompact ? RiArrowRightLine : undefined"
      :trailing-icon="isCompact ? undefined : RiArrowRightLine"
      :aria-label="isCompact ? props.nextLabel : undefined"
      :disabled="props.page >= props.totalPages"
      @click="request(props.page + 1)"
    >
      <template v-if="!isCompact">{{ props.nextLabel }}</template>
    </MeiButton>
  </nav>
</template>
