import { defineComponent, h, type Component, type SVGAttributes } from 'vue';

/**
 * Remix Icon 的 Vue 版：渲染 `<svg><use href="#mei-ri-<name>"></svg>`，路径在首次挂载时
 * 按需注入一张雪碧图。和上游的 @remixicon/react 一样，以 `currentColor` 着色、默认 24×24，
 * 尺寸交给 Tailwind 的 `size-*` 控制；组件上的 `class` 与其他属性原样落到 `<svg>` 上。
 *
 * 上游约定图标以组件引用的方式传入（`leadingIcon={RiAddLine}`），这里保持一致：
 *
 *   import { RiAddLine } from '@mei/ui';
 *   <MeiButton :leading-icon="RiAddLine">New project</MeiButton>
 *   <RiAddLine class="size-5" aria-hidden="true" />
 */
export type IconComponent = Component;

const SPRITE_ID = 'mei-ui-icon-sprite';
const injected = new Set<string>();

/** 把图标路径放进雪碧图（仅浏览器环境；SSR 时在客户端首次渲染后补上） */
function ensureSymbol(kebab: string, inner: string) {
  if (typeof document === 'undefined' || injected.has(kebab)) return;
  let sprite = document.getElementById(SPRITE_ID) as SVGSVGElement | null;
  if (!sprite) {
    sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    sprite.id = SPRITE_ID;
    sprite.setAttribute('aria-hidden', 'true');
    sprite.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
    document.body.appendChild(sprite);
  }
  const symbol = document.createElementNS('http://www.w3.org/2000/svg', 'symbol');
  symbol.id = `mei-ri-${kebab}`;
  symbol.setAttribute('viewBox', '0 0 24 24');
  symbol.setAttribute('fill', 'currentColor');
  symbol.innerHTML = inner;
  sprite.appendChild(symbol);
  injected.add(kebab);
}

/** RiDeleteBin6Line → delete-bin-6-line */
function toKebab(pascal: string) {
  return pascal
    .split(/(?=[A-Z])/)
    .flatMap((part) => part.split(/(?<=\d)(?=\D)|(?<=\D)(?=\d)/))
    .map((part) => part.toLowerCase())
    .join('-');
}

// `#__NO_SIDE_EFFECTS__`：createIcon 只定义组件、不碰 DOM（雪碧图在组件第一次渲染时才注入）。
// 配合生成模块里的 `/* @__PURE__ */`，没被用到的图标在使用方的产物里整段摇掉。
/*#__NO_SIDE_EFFECTS__*/
export function createIcon(name: string, inner: string) {
  const kebab = toKebab(name);
  return defineComponent({
    name,
    inheritAttrs: false,
    // `aria-hidden` is read from the attributes rather than declared as a prop:
    // a prop named `'aria-hidden'` is stored camelCase at runtime (`ariaHidden`),
    // so `props['aria-hidden']` would never see it.
    setup(_props, { attrs }) {
      return () => {
        ensureSymbol(kebab, inner);
        const labelled = attrs['aria-label'] != null || attrs.role === 'img';
        // 装饰性图标默认隐藏于辅助技术；显式传入 aria-label / role="img" 时保留给读屏
        const hidden = attrs['aria-hidden'] ?? (labelled ? undefined : 'true');
        return h(
          'svg',
          {
            ...attrs,
            class: ['remixicon', attrs.class],
            xmlns: 'http://www.w3.org/2000/svg',
            viewBox: '0 0 24 24',
            width: attrs.width ?? 24,
            height: attrs.height ?? 24,
            fill: 'currentColor',
            'aria-hidden': hidden,
          } as SVGAttributes,
          [h('use', { href: `#mei-ri-${kebab}` })],
        );
      };
    },
  });
}
