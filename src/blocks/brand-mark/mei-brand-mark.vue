<script lang="ts">
/**
 * Original MeiUI implementation; no upstream source was used.
 *
 * A small round site mark: the brand logo of a source an agent opened, drawn
 * inside a bordered disc so that a row of them reads as one strip. Made for
 * MeiWebSearch; any list of sites can use it.
 *
 * The logos are the ones MeiUI already ships for MeiSocialButton (the CC0 set
 * behind Iconify's `logos`). A brand that has no logo in that set falls back
 * to a globe, or to the `icon` given for it.
 *
 *   <MeiBrandMark brand="github" />
 *   <MeiBrandMark brand="acme" icon={RiGlobalLine} />  <MeiBrandMark :src="acmeLogoUrl" />
 */
import type { Component } from 'vue';
import { SOCIAL_COLOR_LOGOS, type SocialColorLogo, type SocialColorNode } from '@/base/social-button/social-color-logos';
import { RiGlobalLine } from '@/icons/generated/index';

export interface BrandMarkProps {
  /** Brand id: a key of MeiUI's social-logo set (`github`, `reddit`, `x`, `notion`, …). */
  brand?: string;
  /** A logo of your own, as an image URL. Wins over `brand`. */
  src?: string;
  /** Drawn when the brand has no logo in the set. Default a globe. */
  icon?: Component;
  /** Diameter of the disc, px. Default 20. */
  size?: number;
  /** Draw the bordered disc. Off shows the bare logo in a box of `size`. Default true. */
  bordered?: boolean;
  /** Accessible name; the disc is decorative when omitted. */
  label?: string;
}
</script>

<script setup lang="ts">
import { computed, h, type VNode } from 'vue';
import { cx } from '@/utils/cx';

defineOptions({ name: 'MeiBrandMark' });

const props = withDefaults(defineProps<BrandMarkProps>(), {
  brand: undefined,
  src: undefined,
  icon: undefined,
  size: 20,
  bordered: true,
  label: undefined,
});

const renderNodes = (nodes: SocialColorNode[]): VNode[] =>
  nodes.map((node) => h(node.tag, node.attrs, node.children?.length ? renderNodes(node.children) : undefined));

const logo = computed(() => (props.brand ? SOCIAL_COLOR_LOGOS[props.brand as keyof typeof SOCIAL_COLOR_LOGOS] : undefined));
/** The logo keeps its own aspect ratio inside a box of this size. */
const inner = computed(() => (props.bordered ? Math.round(props.size * 0.6) : Math.round(props.size * 0.8125)));
const fallback = computed(() => props.icon ?? RiGlobalLine);

const mark = computed(() => {
  if (props.src) return () => h('img', { src: props.src, alt: '', width: inner.value, height: inner.value, class: 'object-contain' });
  if (logo.value) {
    const box: SocialColorLogo = logo.value;
    return () =>
      h(
        'svg',
        { viewBox: box.viewBox, width: inner.value, height: inner.value, 'aria-hidden': 'true', class: 'max-h-full max-w-full' },
        renderNodes(box.nodes),
      );
  }
  return undefined;
});
const classes = computed(() =>
  cx(
    'inline-flex shrink-0 items-center justify-center',
    // The disc is what makes a row of marks read as one strip
    props.bordered && 'overflow-hidden rounded-full border border-border-button-default bg-foreground-full',
  ),
);
const style = computed(() => ({ width: `${props.size}px`, height: `${props.size}px` }));
</script>

<template>
  <span :class="classes" :style="style" :role="props.label ? 'img' : undefined" :aria-label="props.label" :aria-hidden="props.label ? undefined : 'true'">
    <component :is="mark" v-if="mark" />
    <component :is="fallback" v-else class="text-foreground-icon-secondary" :style="{ width: `${inner}px`, height: `${inner}px` }" />
  </span>
</template>
