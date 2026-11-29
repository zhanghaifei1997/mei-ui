import { defineComponent, h, type SVGAttributes } from 'vue';
import { cx } from '@/utils/cx';

/**
 * Ported from BoardUI `components/foundations/icons/chevrons.tsx` (MIT).
 *
 * Custom chevron glyphs drawn as vectors in the Board UI Figma file (they are
 * not Remix icons). Paths are copied 1:1 from the Figma export.
 *
 * All icons render `currentColor` and size via Tailwind `size-*` utilities,
 * exactly like the Remix icon components. Pass `class`, `aria-hidden` and any
 * other SVG attributes straight through.
 */
type IconProps = SVGAttributes;

/** 16×16 rounded 2px-stroke chevron. Select triggers, disclosure affordances. */
export const ChevronDownSmall = defineComponent({
  name: 'ChevronDownSmall',
  inheritAttrs: false,
  setup: (_props, { attrs }) => () =>
    h(
      'svg',
      { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true', ...attrs } as IconProps,
      [
        h('path', {
          d: 'M4 7L7.29289 10.2929C7.68342 10.6834 8.31658 10.6834 8.70711 10.2929L12 7',
          stroke: 'currentColor',
          'stroke-width': '2',
          'stroke-linecap': 'round',
        }),
      ],
    ),
});

/** 12×12 rounded 1.5px-stroke chevron. Breadcrumb separator. */
export const ChevronRightSmall = defineComponent({
  name: 'ChevronRightSmall',
  inheritAttrs: false,
  setup: (_props, { attrs }) => () => {
    const { class: className, ...rest } = attrs;
    return h(
      'svg',
      { viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': 'true', ...rest, class: cx('rtl:rotate-180', className as string | undefined) } as IconProps,
      [
        h('path', {
          d: 'M4.5 3L7.14645 5.64645C7.34171 5.84171 7.34171 6.15829 7.14645 6.35355L4.5 9',
          stroke: 'currentColor',
          'stroke-width': '1.5',
          'stroke-linecap': 'round',
        }),
      ],
    );
  },
});

/** 16×16 stacked up/down chevrons. Workspace / account switchers. */
export const ChevronUpDownSmall = defineComponent({
  name: 'ChevronUpDownSmall',
  inheritAttrs: false,
  setup: (_props, { attrs }) => () =>
    h(
      'svg',
      { viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': 'true', ...attrs } as IconProps,
      [
        h('g', { transform: 'translate(4.25 2.56)' }, [
          h('path', {
            d: 'M0.75 7.43934L3.21967 9.90901C3.51256 10.2019 3.98744 10.2019 4.28033 9.90901L6.75 7.43934',
            stroke: 'currentColor',
            'stroke-width': '1.5',
            'stroke-linecap': 'round',
          }),
          h('path', {
            d: 'M0.75 3.43934L3.21967 0.96967C3.51256 0.676777 3.98744 0.676777 4.28033 0.96967L6.75 3.43934',
            stroke: 'currentColor',
            'stroke-width': '1.5',
            'stroke-linecap': 'round',
          }),
        ]),
      ],
    ),
});

/** 24×24 filled rounded triangle chevron. Table column sort indicator. */
export const ChevronSortDown = defineComponent({
  name: 'ChevronSortDown',
  inheritAttrs: false,
  setup: (_props, { attrs }) => () =>
    h(
      'svg',
      { viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true', ...attrs } as IconProps,
      [
        h('path', {
          d: 'M12.7071 15.2929C12.3166 15.6834 11.6834 15.6834 11.2929 15.2929L7.70711 11.7071C7.07714 11.0771 7.52331 10 8.41421 10H15.5858C16.4767 10 16.9229 11.0771 16.2929 11.7071L12.7071 15.2929Z',
          fill: 'currentColor',
        }),
      ],
    ),
});
