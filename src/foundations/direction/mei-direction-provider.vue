<script lang="ts">
/**
 * Ported from BoardUI `components/foundations/direction/direction.tsx` (MIT).
 *
 * Keeps CSS direction, Reka UI's keyboard behaviour and portalled menus in
 * sync for a region. Use at the app root, or nest providers for regions in
 * another language; the default `display: contents` boundary preserves the
 * surrounding layout.
 *
 *   <MeiDirectionProvider locale="ar">…</MeiDirectionProvider>
 *   const direction = useDirection(); // 'rtl' inside, 'ltr' outside
 *
 * MeiUIRoot renders one of these, so Reka UI's portals (dialogs, context
 * menus) follow the island's `portal` setting through `teleportTo`.
 */
export interface DirectionProviderProps {
  /** BCP 47 language tag. Arabic and Hebrew resolve to RTL; Chinese to LTR. Default `zh-CN`. */
  locale?: string;
  /**
   * Where Reka UI's portalled primitives render inside this region: a
   * selector or an element. Left out, they render under `<body>`.
   */
  teleportTo?: string | HTMLElement;
}
</script>

<script setup lang="ts">
import { computed, toRef, useAttrs } from 'vue';
import { ConfigProvider } from 'reka-ui';
import { cx } from '@/utils/cx';
import { DEFAULT_LOCALE, provideDirection } from './direction';

defineOptions({ name: 'MeiDirectionProvider', inheritAttrs: false });

const props = withDefaults(defineProps<DirectionProviderProps>(), { locale: DEFAULT_LOCALE, teleportTo: undefined });
const attrs = useAttrs();

const { direction } = provideDirection(toRef(props, 'locale'));
const classes = computed(() => cx('contents', attrs.class as string | undefined));
const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <ConfigProvider :dir="direction" :locale="props.locale" :teleport-to="props.teleportTo">
    <div v-bind="restAttrs" :lang="props.locale" :dir="direction" :class="classes"><slot /></div>
  </ConfigProvider>
</template>
