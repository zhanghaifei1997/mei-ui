<script lang="ts">
/**
 * Ported from BoardUI 'components/application/theme/theme-toggle.tsx' (MIT).
 *
 * Manual light/dark control. It never reads the operating-system theme.
 * Switching reveals the next theme from the point that was clicked, as an
 * expanding circle (View Transition API); unsupported browsers and
 * reduced-motion users get the same change without the animation.
 *
 *   <MeiThemeToggle />                                  <!-- a sidebar row: "深色模式" + switch -->
 *   <MeiThemeToggle collapsed />                        <!-- icon button for a collapsed rail -->
 *   <MeiThemeToggle appearance="segmented" />           <!-- sun / moon pair -->
 *   <MeiThemeToggle appearance="sidebar-segmented" />   <!-- the pair on the sidebar's own surface -->
 *   <MeiThemeToggle appearance="glass-segmented" />     <!-- the pair over the host's glass nav -->
 *   <MeiThemeToggle appearance="segmented" size="small" />
 *
 * Uncontrolled (no `v-model`), the toggle owns the page's theme: `.dark` on
 * `<html>`, remembered in local storage; see `theme-mode.ts` for
 * `useThemeMode`, `applyTheme` and `applyThemeWithTransition`.
 *
 * Managed (`v-model`), it owns nothing. A host with a theme system of its
 * own passes its state in and listens for the click; the toggle then writes
 * neither `<html>` nor local storage and plays no page-wide transition — it
 * shows the mode it was given and emits `update:modelValue` and `change`:
 *
 *   const isDark = useHostTheme();
 *   <MeiThemeToggle :model-value="isDark ? 'dark' : 'light'" @change="(mode) => host.set(mode)" />
 */
export type ThemeToggleAppearance = 'sidebar' | 'segmented' | 'sidebar-segmented' | 'glass-segmented';

export interface ThemeToggleProps {
  /** Compact icon-only treatment for a collapsed sidebar rail. */
  collapsed?: boolean;
  /**
   * Visual treatment for the control. `glass-segmented` is the landing nav's
   * skin: literal black/white rather than theme tokens, because it sits on
   * the hero shader's near-white band in both themes and a token that follows
   * the page would invert out of sight in dark mode.
   */
  appearance?: ThemeToggleAppearance;
  /** Size of segmented controls; small fits inside dropdown rows. */
  size?: 'small' | 'medium';
  /** Circular reveal duration in milliseconds. */
  transitionDuration?: number;
  /**
   * The mode to show. Passing it puts the toggle under the host's control
   * (`v-model`): it stops writing `<html>` and local storage and only emits.
   */
  modelValue?: ThemeMode;
}

export interface ThemeToggleEmits {
  'update:modelValue': [mode: ThemeMode];
  /** The mode picked, managed or not. */
  change: [mode: ThemeMode];
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useAttrs, type Component } from 'vue';
import { useToggle } from '@/aria/toggle';
import MeiSwitchTrack from '@/base/switch/mei-switch-track.vue';
import { RiMoonLine, RiSunLine } from '@/icons/generated/index';
import { cx } from '@/utils/cx';
import { THEME_TRANSITION_DURATION, applyTheme, applyThemeWithTransition, initialTheme, useThemeMode } from './theme-mode';
import type { ThemeMode, ThemeTransitionOrigin } from './theme-mode';

defineOptions({ name: 'MeiThemeToggle', inheritAttrs: false });

const props = withDefaults(defineProps<ThemeToggleProps>(), {
  collapsed: false,
  appearance: 'sidebar',
  size: 'medium',
  transitionDuration: THEME_TRANSITION_DURATION,
  modelValue: undefined,
});
const emit = defineEmits<ThemeToggleEmits>();
const attrs = useAttrs();

const storeTheme = useThemeMode();
// With a `modelValue` the host owns the theme; the toggle is a view of it
const managed = computed(() => props.modelValue !== undefined);
const theme = computed<ThemeMode>(() => props.modelValue ?? storeTheme.value);
const dark = computed(() => theme.value === 'dark');

// Uncontrolled, the component is self-contained in a customer project:
// whatever this control saved earlier is restored on mount. BoardUI itself
// runs the same lookup before hydration to avoid a first-paint flash.
// Managed, nothing saved here may override what the host decided.
onMounted(() => {
  if (managed.value) return;
  const initial = initialTheme();
  if (initial !== theme.value) applyTheme(initial, { persist: false });
});

/** Keyboard activation reports 0,0; the reveal then starts from the control's center instead. */
function pointerOrigin(event: MouseEvent): ThemeTransitionOrigin | null {
  return event.clientX === 0 && event.clientY === 0 ? null : { x: event.clientX, y: event.clientY };
}

function select(event: MouseEvent, mode: ThemeMode) {
  emit('change', mode);
  if (managed.value) {
    emit('update:modelValue', mode);
    return;
  }
  void applyThemeWithTransition(mode, {
    origin: pointerOrigin(event),
    element: event.currentTarget as HTMLElement | null,
    duration: props.transitionDuration,
  });
}

/* ------------------------------------------------------- segmented pair */

const isSegmented = computed(() => props.appearance !== 'sidebar');
const glass = computed(() => props.appearance === 'glass-segmented');
const small = computed(() => props.size === 'small' && !glass.value);
const sidebarSurface = computed(() => props.appearance === 'sidebar-segmented');

const OPTIONS: { mode: ThemeMode; label: string; title: string; icon: Component }[] = [
  { mode: 'light', label: '切换到浅色模式', title: '浅色模式', icon: RiSunLine },
  { mode: 'dark', label: '切换到深色模式', title: '深色模式', icon: RiMoonLine },
];

const segmentClasses = computed(() =>
  cx(
    'relative inline-flex w-fit items-center gap-1 rounded-full p-1',
    // Mobile: 2px padding + 28px segments = 32px tall, matching the
    // small icon buttons beside it. Desktop keeps the roomier 40px.
    glass.value && 'p-0.5 sm:p-1',
    small.value && 'gap-0.5 p-0.5',
    glass.value
      ? // No track of its own: the host supplies the surface. A fill
        // here would paint over it.
        'z-10 bg-transparent'
      : sidebarSurface.value
        ? 'bg-theme-toggle-sidebar-background'
        : 'bg-background-secondary-default',
    attrs.class as string | undefined,
  ),
);

const thumbClasses = computed(() =>
  cx(
    'pointer-events-none absolute top-1 start-1 size-8 rounded-full',
    'shadow-xs transition-transform duration-200 ease',
    glass.value && 'top-0.5 start-0.5 size-7 sm:top-1 sm:start-1 sm:size-8',
    small.value && 'top-0.5 start-0.5 size-6',
    glass.value
      ? 'bg-white dark:bg-[#2e2e33]'
      : sidebarSurface.value
        ? 'bg-theme-toggle-sidebar-selected-background'
        : 'bg-background-primary-default',
    // Segment width + the 4px gap: 28+4 on mobile, 32+4 above it.
    dark.value &&
      (small.value
        ? 'translate-x-6.5 rtl:-translate-x-6.5'
        : glass.value
          ? 'translate-x-8 rtl:-translate-x-8 sm:translate-x-9 sm:rtl:-translate-x-9'
          : 'translate-x-9 rtl:-translate-x-9'),
  ),
);

const segmentButtonClasses = (selected: boolean) =>
  cx(
    'relative z-10 grid size-8 cursor-pointer place-items-center rounded-full outline-none',
    glass.value && 'size-7 sm:size-8',
    small.value && 'size-6',
    'transition-colors duration-150 ease',
    'focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    glass.value
      ? selected
        ? // Reads against the selected pill, which is white in
          // light and dark grey in dark — so it flips with it.
          'text-black dark:text-white'
        : 'text-black/45 hover:text-black/70 dark:text-white/45 dark:hover:text-white/70'
      : selected
        ? 'text-foreground-icon-primary'
        : 'text-foreground-icon-secondary hover:text-foreground-icon-primary',
  );

/* ------------------------------------------------------------ sidebar row */

const switchRef = shallowRef<HTMLElement | null>(null);
const pointerOriginRef = shallowRef<ThemeTransitionOrigin | null>(null);

const toggle = useToggle({
  isSelected: () => dark.value,
  onChange: (selected) => {
    const mode: ThemeMode = selected ? 'dark' : 'light';
    emit('change', mode);
    if (managed.value) {
      emit('update:modelValue', mode);
    } else {
      const origin = pointerOriginRef.value;
      pointerOriginRef.value = null;
      void applyThemeWithTransition(mode, {
        origin,
        element: switchRef.value,
        duration: props.transitionDuration,
      });
    }
    // A flip the reveal declined (the theme is already there, or one is still
    // running) must not leave the box turned while the theme did not follow.
    nextTick(() => {
      if (switchInput.value && switchInput.value.checked !== dark.value) switchInput.value.checked = dark.value;
    });
  },
});
const { input: switchInput, inputAttrs: switchInputAttrs, isFocusVisible } = toggle;

const switchClasses = computed(() =>
  cx(
    'flex w-full cursor-pointer items-center justify-between rounded-2lg p-2',
    'transition-colors duration-150 ease hover:bg-background-secondary-hover',
    isFocusVisible.value && 'ring-2 ring-inset ring-border-focus-ring',
    attrs.class as string | undefined,
  ),
);

const collapsedClasses = computed(() =>
  cx(
    'flex size-9 cursor-pointer items-center justify-center rounded-2lg',
    'text-foreground-icon-secondary transition-colors duration-150 ease',
    'hover:bg-background-secondary-hover hover:text-foreground-icon-primary',
    'outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
    attrs.class as string | undefined,
  ),
);

const restAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});
</script>

<template>
  <!-- sun / moon pair -->
  <div v-if="isSegmented" v-bind="restAttrs" role="group" aria-label="主题" :class="segmentClasses">
    <span aria-hidden="true" :class="thumbClasses" />
    <button
      v-for="option in OPTIONS"
      :key="option.mode"
      type="button"
      :aria-label="option.label"
      :aria-pressed="theme === option.mode"
      :title="option.title"
      :class="segmentButtonClasses(theme === option.mode)"
      @click="theme !== option.mode && select($event, option.mode)"
    >
      <component :is="option.icon" :class="small ? 'size-3.5' : 'size-4'" aria-hidden="true" />
    </button>
  </div>

  <!-- icon button for a collapsed rail -->
  <button
    v-else-if="props.collapsed"
    v-bind="restAttrs"
    type="button"
    :aria-label="dark ? '切换到浅色模式' : '切换到深色模式'"
    :aria-pressed="dark"
    :title="dark ? '浅色模式' : '深色模式'"
    :class="collapsedClasses"
    @click="select($event, dark ? 'light' : 'dark')"
  >
    <component :is="dark ? RiSunLine : RiMoonLine" class="size-5" aria-hidden="true" />
  </button>

  <!-- a sidebar row -->
  <label
    v-else
    v-bind="restAttrs"
    ref="switchRef"
    :class="switchClasses"
    @pointerdown="pointerOriginRef = { x: $event.clientX, y: $event.clientY }"
  >
    <input ref="switchInput" v-bind="switchInputAttrs" role="switch" class="sr-only" aria-label="深色模式" />
    <span class="flex min-w-0 items-center gap-2">
      <RiMoonLine class="size-5 shrink-0 text-foreground-icon-secondary" aria-hidden="true" />
      <span class="text-body-medium text-text-secondary">深色模式</span>
    </span>
    <MeiSwitchTrack :state="{ isSelected: dark, isDisabled: false, isFocusVisible }" size="sm" shape="pill" />
  </label>
</template>
