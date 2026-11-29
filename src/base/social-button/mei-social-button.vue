<script lang="ts">
/**
 * Ported from BoardUI `components/base/social-button/social-button.tsx` (MIT).
 *
 * Sign-in button for a third-party provider — 24 of them, from Google and
 * Apple through to Okta and Auth0, plus `custom` for anything else.
 *
 *   <MeiSocialButton brand="google" @click="signIn('google')" />     使用 Google 继续
 *   <MeiSocialButton brand="github" appearance="white" />            outlined, colour mark
 *   <MeiSocialButton brand="apple" icon-only />                      square, logo only
 *   <MeiSocialButton brand="figma" href="/auth/figma" />             renders an anchor
 *
 * The brand is named, not passed as artwork: `brand="google"` supplies the
 * logo, the brand colour and the accessible label together, so a stack of
 * these cannot drift out of sync. For a provider that is not built in, pass
 * `brand="custom"` and a `config` (a Vue component for the mark, a label and
 * a colour).
 *
 * Three appearances. `colorful` (default) fills with the brand colour and
 * puts a white glyph on it. `black` is the same shape in high-contrast solid
 * black. `white` is the outlined treatment, and the one that shows each
 * provider's real multi-colour mark, which is what most sign-in screens use.
 *
 * One rounding, deliberately: a sign-in stack reads as a set, and mixing pill
 * and square corners across providers is noise rather than expression.
 *
 * With an `href` the control is an anchor (OAuth starts are navigations),
 * otherwise a `<button type="button">`. The default slot replaces the label.
 */
export type SocialBrand = SocialProvider | 'custom';
export type SocialButtonSize = 'medium' | 'small';
export type SocialButtonAppearance = 'colorful' | 'black' | 'white';

/** Everything a brand needs, for providers that are not built in. */
export interface SocialBrandConfig {
  /** A Vue component that draws the mark (any icon component). */
  icon: IconComponent;
  /** Used in the label and as the accessible name. Defaults to "SSO". */
  label?: string;
  /** Fill for `colorful`. Defaults to black. */
  color?: string;
}

export interface SocialButtonProps {
  brand: SocialBrand;
  /** Required when `brand="custom"`; ignored otherwise. */
  config?: SocialBrandConfig;
  size?: SocialButtonSize;
  appearance?: SocialButtonAppearance;
  /** Square button showing only the logo; the label becomes the aria-label. */
  iconOnly?: boolean;
  /** Drop the fixed width and fill the container instead. */
  fullWidth?: boolean;
}
</script>

<script setup lang="ts">
import { computed, defineComponent, h, useAttrs, type PropType, type VNode } from 'vue';
import { cx, sortCx } from '@/utils/cx';
import type { IconComponent } from '@/icons/create-icon';
import { SOCIAL_PROVIDERS, type SocialProvider } from './social-providers';
import { SOCIAL_COLOR_LOGOS, type SocialColorLogo, type SocialColorNode } from './social-color-logos';

defineOptions({ name: 'MeiSocialButton', inheritAttrs: false });

const props = withDefaults(defineProps<SocialButtonProps>(), {
  size: 'medium',
  appearance: 'colorful',
  iconOnly: false,
  fullWidth: false,
});
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

/**
 * Brands whose real mark is drawn in near-black. On a dark surface they
 * disappear into it, so dark mode repaints their paths white — the official
 * treatment both publish for dark backgrounds. Colourful marks (Google,
 * Slack) are left exactly as drawn.
 */
const DARK_INVERTED_BRANDS = new Set<SocialBrand>(['apple', 'github', 'x']);

const styles = sortCx({
  base: [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap overflow-hidden',
    'font-sans select-none cursor-pointer',
    'button-press-motion',
    'transition-[background-color,border-color,box-shadow,color,filter] duration-150 ease',
    'outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-border-focus-ring',
    'disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60',
  ].join(' '),
  // Heights, radii and glyph sizes are the base Button's medium and small to
  // the pixel, so a social button can sit in a form beside a Button without
  // a half-step in the rhythm. The fixed width is the one addition: a column
  // of providers should line up without a wrapper doing the work, and
  // `fullWidth` opts out.
  size: {
    medium: 'h-9 w-[300px] rounded-2lg px-3 text-body-medium',
    small: 'h-8 w-[250px] rounded-lg px-2.5 text-body-medium',
  },
  iconOnlySize: {
    medium: 'size-9 w-9 rounded-2lg px-0',
    small: 'size-8 w-8 rounded-lg px-0',
  },
  // A touch under the base Button's icon sizes (20/18): a brand mark is
  // denser than a line icon and reads heavier at the same box.
  glyph: {
    medium: 'size-[18px] shrink-0',
    small: 'size-4 shrink-0',
  },
  appearance: {
    // The same recipe as `bg-button-primary`: a 180deg gradient from the
    // brand colour into a darker stop, with the system's own button shadow.
    // A flat fill read as a foreign control next to BoardUI's own buttons.
    // The gradient itself is set inline, since it is per-brand.
    colorful: 'text-white shadow-xs',
    black: 'bg-neutral-950 text-white shadow-xs hover:bg-neutral-800 active:bg-neutral-900',
    // Matches the system's secondary button, so it sits in a form beside the
    // rest of BoardUI without looking like a different family.
    white: [
      'bg-background-primary-default text-text-primary',
      'border border-border-button-default shadow-xs',
      'hover:bg-background-primary-hover hover:border-border-button-hover',
      'active:bg-background-primary-active active:border-border-button-active',
    ].join(' '),
  },
});

const renderNodes = (nodes: SocialColorNode[]): VNode[] =>
  nodes.map((node) => h(node.tag, node.attrs, node.children?.length ? renderNodes(node.children) : undefined));

/** A full-colour mark: the parsed node tree of `social-color-logos.ts`, rendered with `h()`. */
const MeiSocialColorMark = defineComponent({
  name: 'MeiSocialColorMark',
  props: { logo: { type: Object as PropType<SocialColorLogo>, required: true } },
  setup(markProps, { attrs: markAttrs }) {
    return () => h('svg', { ...markAttrs, viewBox: markProps.logo.viewBox, 'aria-hidden': 'true' }, renderNodes(markProps.logo.nodes));
  },
});

const custom = computed(() => props.brand === 'custom');
const meta = computed(() => (custom.value ? undefined : SOCIAL_PROVIDERS[props.brand as SocialProvider]));
const label = computed(() => (custom.value ? (props.config?.label ?? 'SSO') : meta.value?.label ?? props.brand));
const fill = computed(() => (custom.value ? (props.config?.color ?? '#000000') : meta.value?.brand ?? '#000000'));

// The outlined treatment is where the real multi-colour mark belongs: on a
// brand or black fill it would fight the background. Not every provider has
// one upstream (see social-color-logos.ts), so a missing mark falls back to
// the monochrome glyph tinted with the brand colour.
const colorLogo = computed(() => (props.appearance === 'white' && !custom.value ? SOCIAL_COLOR_LOGOS[props.brand as SocialProvider] : undefined));

const glyphClasses = computed(() =>
  cx(styles.glyph[props.size], colorLogo.value && DARK_INVERTED_BRANDS.has(props.brand) && 'dark:[&_path]:fill-white'),
);

// A brand whose colour is a system token (Google) hands the fill straight
// to `bg-button-primary`, so it is the primary button, gradient, hover and
// active included, rather than an approximation of it. Every other brand
// gets that gradient's shape derived from its own colour: down in
// lightness and up slightly in chroma, which is what blue-500 → blue-600
// does. Mixing toward black instead would wash the second stop out.
const systemFill = computed(() => props.appearance === 'colorful' && fill.value.startsWith('var('));

const classes = computed(() =>
  cx(
    styles.base,
    props.iconOnly ? styles.iconOnlySize[props.size] : styles.size[props.size],
    styles.appearance[props.appearance],
    // `bg-button-primary` carries its own hover and active gradients; the
    // derived brands need the brightness shift instead.
    systemFill.value ? 'bg-button-primary' : props.appearance === 'colorful' && 'hover:brightness-[1.06] active:brightness-95',
    props.fullWidth && !props.iconOnly && 'w-full',
    attrs.class as string | undefined,
  ),
);

// The visible label already names the brand; when it is hidden the element
// needs that name back, or the control announces as unlabelled.
const accessibleName = computed(() => (props.iconOnly ? `使用 ${label.value} 继续` : undefined));

const inlineStyle = computed(() =>
  props.appearance === 'colorful' && !systemFill.value
    ? { backgroundImage: `linear-gradient(180deg, ${fill.value} 0%, oklch(from ${fill.value} calc(l - 0.04) calc(c + 0.01) h) 100%)` }
    : undefined,
);

const isLink = computed(() => typeof attrs.href === 'string' && attrs.href.length > 0);
const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
// On the filled appearances the glyph rides the white label; outlined
// falls back to the brand colour so it is not a grey smudge.
const monoStyle = computed(() => (props.appearance === 'white' && meta.value ? { color: meta.value.brand } : undefined));
</script>

<template>
  <component :is="isLink ? 'a' : 'button'" v-bind="{ type: isLink ? undefined : 'button', ...rootAttrs }" :aria-label="accessibleName" :class="classes" :style="inlineStyle">
    <span v-if="custom" :class="cx(styles.glyph[props.size], 'inline-flex items-center justify-center')">
      <component :is="props.config?.icon" v-if="props.config?.icon" class="size-full" />
    </span>
    <MeiSocialColorMark v-else-if="colorLogo" :logo="colorLogo" :class="glyphClasses" />
    <svg v-else-if="meta" :viewBox="meta.viewBox" aria-hidden="true" :class="glyphClasses" :style="monoStyle">
      <path :d="meta.path" fill="currentColor" />
    </svg>
    <span v-if="!props.iconOnly" class="truncate"><slot>{{ `使用 ${label} 继续` }}</slot></span>
  </component>
</template>
