<script lang="ts">
/**
 * The recommended entry point: a `.mei-ui` island. Everything inside gets
 * MeiUI's tokens, base styles and utilities; everything outside is untouched.
 *
 *   <MeiUIRoot locale="zh-CN" theme="dark">
 *     <MeiButton>保存</MeiButton>
 *   </MeiUIRoot>
 *
 * Theme is local to the island: `theme="dark"` darkens only this subtree, and
 * `theme="auto"` follows the operating system. Without a `theme`, the island
 * follows the page — it is dark whenever an ancestor carries `.dark` (the
 * usual `next-themes` / `useDark` setup) or `data-mei-theme="dark"`.
 *
 * Everything set here reaches portalled content too (tooltips, menus,
 * dialogs render under `<body>`): the forced theme, `theme-class`,
 * `theme-vars`, the font and the overlay z-index all travel with a portal.
 *
 * A host with a theme system of its own drives the island from it, instead of
 * letting MeiUI's toggle write to `<html>`:
 *
 *   <MeiUIRoot :theme="isDark ? 'dark' : 'light'" font="inherit"
 *              :theme-vars="{ '--mei-color-accent-500': '#3F54E2', '--mei-z-index-base': '2000' }">
 *     <MeiThemeToggle v-model="isDark ? 'dark' : 'light'" />
 *   </MeiUIRoot>
 */
export interface UI_ROOT_Props {
  /**
   * BCP 47 tag: the locale of every `Intl` format in the island, and the
   * `lang` of its content. Arabic and Hebrew also switch the island to RTL.
   * Default `zh-CN`.
   */
  locale?: string;
  /** ISO 4217 code `formatCurrency` uses in this island. Default `CNY`. */
  currency?: string;
  /**
   * `light` / `dark` force the island, whatever the page around it is; `auto`
   * follows the operating system. Left out, the island follows the page.
   */
  theme?: IslandThemeMode;
  /** Extra classes for the island and its portals — a theme of the host's own, e.g. `mei-theme-x`. */
  themeClass?: string;
  /**
   * CSS variables set inline on the island and its portals. Inline, so they
   * win over MeiUI's defaults whatever the load order: an accent ramp
   * (`--mei-color-accent-50…950`), `--mei-radius-*`, `--mei-shadow-*`,
   * `--mei-font-inter`, `--mei-font-mono-source`, `--mei-template-preview-height`,
   * `--mei-z-index-base`.
   */
  themeVars?: Record<string, string>;
  /** `mei` (default) uses MeiUI's font stack; `inherit` takes the host's. */
  font?: IslandFont;
  /**
   * Where portalled overlays render: a selector, an element, or `false` to
   * render them in place. Left out they render under `<body>`.
   */
  portal?: IslandPortal;
  /** HTML tag for the island element. Default `div`. */
  as?: string;
}
</script>

<script setup lang="ts">
import { computed, onUnmounted, ref, toRef, useAttrs, watchEffect } from 'vue';
import { cx } from '@/utils/cx';
import { provideIsland, type IslandFont, type IslandPortal, type IslandTheme, type IslandThemeMode } from '@/aria/island';
import MeiDirectionProvider from '@/foundations/direction/mei-direction-provider.vue';
import { DEFAULT_LOCALE } from '@/foundations/direction/direction';
import { DEFAULT_CURRENCY } from '@/foundations/format/format';

defineOptions({ name: 'MeiUIRoot', inheritAttrs: false });

const props = withDefaults(defineProps<UI_ROOT_Props>(), {
  locale: DEFAULT_LOCALE,
  currency: DEFAULT_CURRENCY,
  theme: undefined,
  themeClass: '',
  themeVars: () => ({}),
  font: 'mei',
  portal: undefined,
  as: 'div',
});
const attrs = useAttrs();

const systemDark = ref(false);
let media: MediaQueryList | null = null;
const onChange = (event: MediaQueryListEvent) => {
  systemDark.value = event.matches;
};
watchEffect((onCleanup) => {
  if (props.theme !== 'auto' || typeof window === 'undefined') return;
  media = window.matchMedia('(prefers-color-scheme: dark)');
  systemDark.value = media.matches;
  media.addEventListener('change', onChange);
  onCleanup(() => media?.removeEventListener('change', onChange));
});
onUnmounted(() => media?.removeEventListener('change', onChange));

// `auto` resolves to a forced theme as well: a system in light mode is light
// even on a page the host darkened. `null` (no `theme`) follows the page.
const theme = computed<IslandTheme | null>(() => {
  if (props.theme === 'dark' || props.theme === 'light') return props.theme;
  if (props.theme === 'auto') return systemDark.value ? 'dark' : 'light';
  return null;
});

// Portalled content (tooltips, menus, dialogs) cannot inherit from this element;
// it reads the island context and re-creates the island on its own root.
provideIsland({
  theme,
  themeClass: toRef(props, 'themeClass'),
  themeVars: toRef(props, 'themeVars'),
  font: toRef(props, 'font'),
  portal: toRef(props, 'portal'),
  locale: toRef(props, 'locale'),
  currency: toRef(props, 'currency'),
});

// With the portal off, overlays render in place and fill the island's element: it has to be their containing block
const classes = computed(() =>
  cx('mei-ui', props.themeClass, theme.value === 'dark' && 'dark', props.portal === false && 'relative', attrs.class as string | undefined),
);
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
const tag = computed(() => props.as ?? 'div');
const themeVars = computed(() => (Object.keys(props.themeVars).length > 0 ? { ...props.themeVars } : undefined));
// Reka UI's portals render in place when the host turned the portal off
const teleportTo = computed(() => (props.portal === false ? undefined : props.portal));
</script>

<template>
  <component
    :is="tag"
    v-bind="restAttrs"
    :class="classes"
    :data-mei-theme="theme ?? undefined"
    :data-mei-font="props.font === 'inherit' ? 'inherit' : undefined"
    :style="themeVars"
  >
    <MeiDirectionProvider :locale="props.locale" :teleport-to="teleportTo"><slot /></MeiDirectionProvider>
  </component>
</template>
