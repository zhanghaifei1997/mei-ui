import {
  computed,
  getCurrentInstance,
  inject,
  provide,
  shallowRef,
  type ComponentInternalInstance,
  type ComputedRef,
  type CSSProperties,
  type InjectionKey,
  type Ref,
  type ShallowRef,
} from 'vue';

/**
 * The `.mei-ui` island a component belongs to. Portalled content (tooltips,
 * popovers, dialogs, menus) renders under `<body>`, outside the island's DOM
 * subtree, so it cannot inherit the island's theme: portals read this context
 * instead and put what makes an island — the class, the resolved theme, the
 * host's theme class and variables, the font choice — on their own root
 * (`useIslandRoot()`), which is all the namespaced stylesheet needs.
 */

/** What `<MeiUIRoot theme="…">` accepts. `auto` follows the operating system. */
export type IslandThemeMode = 'light' | 'dark' | 'auto';

/** A resolved theme. `null` means "follow the page": dark whenever an ancestor carries `.dark` or `data-mei-theme="dark"`. */
export type IslandTheme = 'light' | 'dark';

/** `mei` uses MeiUI's own font stack; `inherit` takes the host's. */
export type IslandFont = 'mei' | 'inherit';

/**
 * Where portalled content is rendered: a selector, an element, `false` for in
 * place (inside the island's own DOM), or `undefined` for `<body>`.
 */
export type IslandPortal = string | HTMLElement | false | undefined;

export interface IslandContextValue {
  /** The theme the host forced on this island, or `null` when it follows the page. */
  theme: Ref<IslandTheme | null>;
  /** Extra classes the host put on the island (`theme-class`), e.g. a theme of its own. */
  themeClass: Ref<string>;
  /** CSS variables the host set on the island (`theme-vars`), e.g. an accent ramp or `--mei-z-index-base`. */
  themeVars: Ref<Record<string, string>>;
  font: Ref<IslandFont>;
  portal: Ref<IslandPortal>;
  /** BCP 47 tag every `Intl` format in the island uses. Default `zh-CN`. */
  locale: Ref<string>;
  /** ISO 4217 code `formatCurrency` uses. Default `CNY`. */
  currency: Ref<string>;
}

export const IslandContextKey: InjectionKey<IslandContextValue> = Symbol('MeiIsland');

export function provideIsland(value: IslandContextValue) {
  provide(IslandContextKey, value);
}

/** The surrounding island, or `null` outside a MeiUIRoot (the portal then follows the page). */
export function useIsland(): IslandContextValue | null {
  const island = inject(IslandContextKey, null);
  if (import.meta.env.DEV) warnOutsideIsland(getCurrentInstance(), island === null);
  return island;
}

/* ---------------------------------------------------- development warning */

// Dev-only state, created on first use: nothing runs while the module loads
let warned: WeakSet<object> | null = null;

/**
 * Dev-only: a MeiUI component rendered outside a MeiUIRoot gets none of the
 * island's styles — its rules are all scoped to `.mei-ui`, so the element
 * renders unstyled, without any error. Said once per component instance.
 */
function warnOutsideIsland(instance: ComponentInternalInstance | null, outside: boolean) {
  if (!outside || !instance) return;
  warned ??= new WeakSet();
  if (warned.has(instance)) return;
  warned.add(instance);
  const name = instance.type.name ?? instance.type.__name ?? 'MeiUI component';
  console.warn(`[MeiUI] <${name}> is rendered outside a <MeiUIRoot>, so it has none of MeiUI's styles. Wrap it in a MeiUIRoot.`);
}

/**
 * Dev-only, called from `cx()`: the one helper every component's root class
 * goes through, so a component that never asks for the island (a button) is
 * caught as well as one that does (a portal root).
 */
export function assertInsideIsland() {
  if (!import.meta.env.DEV) return;
  const instance = getCurrentInstance();
  if (!instance || warned?.has(instance)) return;
  // The lookup inject() makes: the provides of the instance and of each ancestor
  for (let current: ComponentInternalInstance | null = instance; current; current = current.parent) {
    if (IslandContextKey in (current as unknown as { provides: Record<PropertyKey, unknown> }).provides) return;
  }
  warnOutsideIsland(instance, true);
}

/* ---------------------------------------------------------- portal roots */

/** What a portalled root binds to be the island it was opened from. */
export interface IslandRoot {
  /** Bind as `:class`: the host's theme class, plus `dark` when the island resolved to dark. */
  class: ComputedRef<string>;
  /** Bind as `v-bind`: `data-mei-theme` and `data-mei-font`. */
  data: ComputedRef<IslandRootData>;
  /** Bind as `:style`: the host's variables, inline so they win over the stylesheet. */
  style: ComputedRef<CSSProperties | undefined>;
  /** Bind as `v-bind` on a plain root: `data` and `style` in one object. */
  attrs: ComputedRef<IslandRootAttrs>;
  /** The resolved theme, for logic that needs it. */
  theme: ComputedRef<IslandTheme | null>;
}

export interface IslandRootData {
  'data-mei-theme'?: IslandTheme;
  'data-mei-font'?: IslandFont;
}

export interface IslandRootAttrs extends IslandRootData {
  style?: CSSProperties;
}

/**
 * The classes, data attributes and inline variables a portalled root needs to
 * be the same island as the one it was opened from. Every portal root uses it,
 * so a theme forced on MeiUIRoot, a theme class, theme variables, the font
 * choice and the z-index base all reach portalled content:
 *
 *   const island = useIslandRoot();
 *   <Teleport to="body">
 *     <div v-bind="island.attrs.value" class="mei-ui mei-island" :class="island.class.value">…</div>
 *   </Teleport>
 *
 * Outside a MeiUIRoot the root is a plain island that follows the page.
 */
export function useIslandRoot(): IslandRoot {
  const island = useIsland();
  const theme = computed(() => island?.theme.value ?? null);
  const style = computed<CSSProperties | undefined>(() => {
    const vars = island?.themeVars.value;
    return vars && Object.keys(vars).length > 0 ? { ...vars } : undefined;
  });
  const data = computed<IslandRootData>(() => ({
    'data-mei-theme': theme.value ?? undefined,
    'data-mei-font': island?.font.value === 'inherit' ? 'inherit' : undefined,
  }));
  return {
    theme,
    data,
    style,
    attrs: computed<IslandRootAttrs>(() => ({ ...data.value, style: style.value })),
    class: computed(() => {
      const extra = island?.themeClass.value ?? '';
      const dark = theme.value === 'dark' ? 'dark' : '';
      return [extra, dark].filter(Boolean).join(' ');
    }),
  };
}

export interface PortalTarget {
  to: string | HTMLElement;
  disabled: boolean;
  /** Resolve the target after the rest of the app has mounted: a selector may name an element of the same tick. */
  defer: boolean;
}

/**
 * What a `<Teleport>` takes. In place when the host turned the portal off
 * (`portal={false}`); otherwise the host's target, or `<body>`.
 */
export function usePortalTarget(): ComputedRef<PortalTarget> {
  const island = useIsland();
  return computed(() => {
    const portal = island?.portal.value;
    if (portal === false) return { to: 'body', disabled: true, defer: false };
    if (portal === undefined || portal === null) return { to: 'body', disabled: false, defer: false };
    return { to: portal, disabled: false, defer: typeof portal === 'string' };
  });
}

/**
 * What Reka UI's `*Portal` components take. Bind the result:
 * `<DialogPortal v-bind="portal">`. Reka defaults to `<body>` when `to` is
 * left out, and renders in place when `disabled` is set.
 */
export function useRekaPortal(): ComputedRef<{ to?: string | HTMLElement; disabled?: boolean; defer?: boolean }> {
  const target = usePortalTarget();
  return computed(() => {
    const { to, disabled, defer } = target.value;
    return { to: to === 'body' ? undefined : to, disabled: disabled || undefined, defer: defer || undefined };
  });
}

/**
 * True when portalled overlays land inside a container of the host's rather
 * than `<body>`. Such an overlay is then sized to its container (`absolute
 * inset-0`) instead of the viewport (`fixed inset-x-0 top-0`).
 */
export function useContainerOverlay(): ComputedRef<boolean> {
  const target = usePortalTarget();
  return computed(() => target.value.disabled || target.value.to !== 'body');
}

/**
 * The element a floating panel anchors to. The trigger component provides it,
 * the panel consumes it; both are tied together by Vue's component tree, so
 * the panel can live in a portal anywhere.
 */
export const FloatingAnchorKey: InjectionKey<ShallowRef<HTMLElement | null>> = Symbol('MeiFloatingAnchor');

export function provideFloatingAnchor(anchor: ShallowRef<HTMLElement | null>) {
  provide(FloatingAnchorKey, anchor);
  return anchor;
}

/** The trigger element a panel anchors to. Without a trigger the anchor stays empty and the panel never positions. */
export function useFloatingAnchor(): ShallowRef<HTMLElement | null> {
  return inject(FloatingAnchorKey, null, true) ?? shallowRef<HTMLElement | null>(null);
}
