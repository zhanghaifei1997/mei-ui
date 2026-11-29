import { defineComponent, h, type VNode } from 'vue';
import { cx } from '@/utils/cx';

/**
 * Ported from BoardUI `components/base/date-picker/shared.tsx` (MIT).
 *
 * Exact paths from Figma's month-nav chevrons (node 3869:5461 / 3869:5528) — a
 * 16×16 glyph, 2px round-capped stroke, mirrored around x=8.
 */

export const ChevronLeft16 = defineComponent({
  name: 'ChevronLeft16',
  setup(_, { attrs }) {
    return () =>
      h(
        'svg',
        {
          width: 16,
          height: 16,
          viewBox: '0 0 16 16',
          fill: 'none',
          'aria-hidden': 'true',
          ...attrs,
          class: cx('rtl:rotate-180', attrs.class as string | undefined),
        } as Record<string, unknown>,
        [
          h('path', {
            d: 'M9 4L5.70711 7.29289C5.31658 7.68342 5.31658 8.31658 5.70711 8.70711L9 12',
            stroke: 'currentColor',
            'stroke-width': 2,
            'stroke-linecap': 'round',
          }),
        ],
      );
  },
});

export const ChevronRight16 = defineComponent({
  name: 'ChevronRight16',
  setup(_, { attrs }) {
    return () =>
      h(
        'svg',
        {
          width: 16,
          height: 16,
          viewBox: '0 0 16 16',
          fill: 'none',
          'aria-hidden': 'true',
          ...attrs,
          class: cx('rtl:rotate-180', attrs.class as string | undefined),
        } as Record<string, unknown>,
        [
          h('path', {
            d: 'M7 4L10.2929 7.29289C10.6834 7.68342 10.6834 8.31658 10.2929 8.70711L7 12',
            stroke: 'currentColor',
            'stroke-width': 2,
            'stroke-linecap': 'round',
          }),
        ],
      );
  },
});

export type ChevronProps = Record<string, never> & { class?: string };
export type { VNode };
