/**
 * Ported from BoardUI 'components/application/theme/theme-toggle.tsx' (MIT).
 *
 * The theme store behind MeiThemeToggle: a manual light/dark mode that never
 * reads the operating-system theme. The mode is the `.dark` class on `<html>`
 * (what MeiUI islands and the usual `next-themes` / `useDark` setups already
 * key on), persisted in local storage, and revealed from the click point with
 * the View Transition API:
 *
 *   import { applyTheme, applyThemeWithTransition, useThemeMode } from '@mei/ui';
 *
 *   const theme = useThemeMode();                  // Ref<'light' | 'dark'>
 *   applyTheme('dark');                            // switch now, and remember it
 *   applyThemeWithTransition('dark', { origin });  // circular reveal from a point
 *
 * Two adjustments for a library that lives inside someone else's page:
 * - the key and the event are namespaced (`mei-ui:theme`, `mei-ui:theme-change`);
 * - the "freeze every transition while the new frame is captured" rule applies
 *   to MeiUI islands only, never to the host's own elements.
 *
 * A host with a theme system of its own should not use this store at all —
 * two preferences would fight over `<html>`. It drives its islands instead
 * (`<MeiUIRoot :theme="…">`) and renders the toggle in its managed form
 * (`<MeiThemeToggle v-model="…">`), which only reports the click.
 *
 * Nothing here touches the DOM while the module loads; `<html>` is first read
 * when `useThemeMode()` or `applyTheme()` is called.
 */
import { nextTick, readonly, shallowRef, type Ref, type ShallowRef } from 'vue';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'mei-ui:theme';
export const THEME_CHANGE_EVENT = 'mei-ui:theme-change';
export const THEME_TRANSITION_DURATION = 820;

const THEME_TRANSITION_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';
const THEME_TRANSITION_STYLE_ID = 'mei-ui-theme-transition-style';
const THEME_TRANSITIONING_CLASS = 'mei-theme-transitioning';

export type ThemeTransitionOrigin = { x: number; y: number };

type ViewTransition = {
  ready: Promise<void>;
  finished: Promise<void>;
};

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void | Promise<void>) => ViewTransition;
};

let themeTransitionRunning = false;

function createBlurCircleMask() {
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">',
    '<defs><filter id="blur" x="-50%" y="-50%" width="200%" height="200%">',
    '<feGaussianBlur stdDeviation="2" /></filter></defs>',
    '<circle cx="50" cy="50" r="42" fill="white" filter="url(#blur)" />',
    '</svg>',
  ].join('');

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * The reveal, as a short-lived stylesheet. It has to be injected at runtime:
 * it styles the document-wide view-transition pseudo-elements and the `.dark`
 * class sits on `<html>`, so none of it can live in the island's scoped CSS
 * (which is also where upstream's `::view-transition-*(root)` stacking rules
 * from globals.css went).
 */
function installThemeTransitionStyle({ x, y }: ThemeTransitionOrigin, radius: number, duration: number) {
  document.getElementById(THEME_TRANSITION_STYLE_ID)?.remove();

  const mask = createBlurCircleMask();
  const finalMaskSize = radius * 2.5;
  const finalMaskX = x - finalMaskSize / 2;
  const finalMaskY = y - finalMaskSize / 2;
  const style = document.createElement('style');
  style.id = THEME_TRANSITION_STYLE_ID;
  style.textContent = [
    '::view-transition-old(root) { z-index: 1; }',
    '::view-transition-new(root) { z-index: 2; }',
    '::view-transition-new(root) {',
    `  -webkit-mask-image: ${mask};`,
    `  mask-image: ${mask};`,
    '  -webkit-mask-repeat: no-repeat;',
    '  mask-repeat: no-repeat;',
    `  animation: mei-theme-mask-reveal ${duration}ms ${THEME_TRANSITION_EASING} both;`,
    `  transform-origin: ${x}px ${y}px;`,
    '  will-change: -webkit-mask-size, -webkit-mask-position, mask-size, mask-position;',
    '}',
    '@keyframes mei-theme-mask-reveal {',
    '  from {',
    `    -webkit-mask-position: ${x}px ${y}px;`,
    `    mask-position: ${x}px ${y}px;`,
    '    -webkit-mask-size: 0px 0px;',
    '    mask-size: 0px 0px;',
    '  }',
    '  to {',
    `    -webkit-mask-position: ${finalMaskX}px ${finalMaskY}px;`,
    `    mask-position: ${finalMaskX}px ${finalMaskY}px;`,
    `    -webkit-mask-size: ${finalMaskSize}px ${finalMaskSize}px;`,
    `    mask-size: ${finalMaskSize}px ${finalMaskSize}px;`,
    '  }',
    '}',
    // Components often have their own hover/focus color transitions. Freeze
    // them while the browser captures the next theme so the expanding circle
    // contains the fully resolved new palette instead of a frame that is
    // still fading from the old one.
    `.${THEME_TRANSITIONING_CLASS} .mei-ui,`,
    `.${THEME_TRANSITIONING_CLASS} .mei-ui *,`,
    `.${THEME_TRANSITIONING_CLASS}.mei-ui,`,
    `.${THEME_TRANSITIONING_CLASS}.mei-ui * { transition: none !important; }`,
  ].join('\n');
  document.head.appendChild(style);
  return style;
}

function readStoredTheme(): ThemeMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'dark' ? 'dark' : stored === 'light' ? 'light' : null;
  } catch {
    return null;
  }
}

/** The saved preference, or "light" when nothing usable was saved. */
function storedTheme(): ThemeMode {
  return readStoredTheme() ?? 'light';
}

function currentTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/* The one piece of state: `.dark` on <html>`, mirrored for Vue. Created on
 * first use (nothing runs while the module loads, so a bundler can drop the
 * module when nothing asks for the theme) and synced with the page then. */
let modeRef: ShallowRef<ThemeMode> | null = null;
let readonlyMode: Readonly<Ref<ThemeMode>> | null = null;
let listening = false;

function mode(): ShallowRef<ThemeMode> {
  if (!modeRef || !readonlyMode) {
    const created = shallowRef<ThemeMode>('light');
    modeRef = created;
    readonlyMode = readonly(created);
  }
  return modeRef;
}

/** Watches `<html>` so the mode stays true whatever sets it: this store, another tab, or the host app's own switch. */
function listen() {
  if (listening || typeof window === 'undefined') return;
  listening = true;
  mode().value = currentTheme();

  window.addEventListener('storage', (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    applyTheme(event.newValue === 'dark' ? 'dark' : 'light', { persist: false });
  });

  new MutationObserver(() => {
    mode().value = currentTheme();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}

export function applyTheme(theme: ThemeMode, { persist = true }: { persist?: boolean } = {}) {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
  // Synced here as well as by the observer: the flip must be in the
  // same tick as the class, so a view transition captures what re-renders.
  mode().value = theme;
  listen();
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // The control remains usable when storage is blocked or unavailable.
    }
  }
  window.dispatchEvent(new CustomEvent(THEME_CHANGE_EVENT, { detail: theme }));
}

function elementCenter(element: HTMLElement | null): ThemeTransitionOrigin {
  if (!element) {
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  }
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function normalizedOrigin(origin: ThemeTransitionOrigin | null, element: HTMLElement | null): ThemeTransitionOrigin {
  const fallback = elementCenter(element);
  const x = origin?.x ?? fallback.x;
  const y = origin?.y ?? fallback.y;
  return {
    x: Math.min(Math.max(x, 0), window.innerWidth),
    y: Math.min(Math.max(y, 0), window.innerHeight),
  };
}

/**
 * Reveals the next theme from the interaction point using the View Transition
 * API. Keyboard activation starts at the control's center. Unsupported
 * browsers and reduced-motion users receive the same immediate theme change.
 */
export async function applyThemeWithTransition(
  theme: ThemeMode,
  {
    origin = null,
    element = null,
    duration = THEME_TRANSITION_DURATION,
  }: {
    origin?: ThemeTransitionOrigin | null;
    element?: HTMLElement | null;
    duration?: number;
  } = {},
) {
  if (typeof document === 'undefined' || currentTheme() === theme) return;

  const transitionDocument = document as ViewTransitionDocument;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!transitionDocument.startViewTransition || reduceMotion) {
    applyTheme(theme);
    return;
  }
  if (themeTransitionRunning) return;

  const { x, y } = normalizedOrigin(origin, element);
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  themeTransitionRunning = true;
  document.documentElement.classList.add(THEME_TRANSITIONING_CLASS);
  const transitionStyle = installThemeTransitionStyle({ x, y }, radius, duration);
  try {
    const transition = transitionDocument.startViewTransition(async () => {
      applyTheme(theme);
      // Let Vue flush what re-renders on the theme before the browser captures the new frame
      await nextTick();
    });

    await transition.ready;
    await transition.finished;
  } catch {
    // If the browser aborts a transition mid-flight, the theme still changes.
    if (currentTheme() !== theme) applyTheme(theme);
  } finally {
    transitionStyle.remove();
    document.documentElement.classList.remove(THEME_TRANSITIONING_CLASS);
    themeTransitionRunning = false;
  }
}

/** The page's current theme, reactive. */
export function useThemeMode(): Readonly<Ref<ThemeMode>> {
  listen();
  return readonlyMode!;
}

/**
 * What a freshly mounted, unmanaged toggle should apply. The saved preference
 * wins — unless the host has already put the page in dark mode by its own
 * means (an inline script, its own store) and this control never saved
 * anything: then the host's choice stands.
 */
export function initialTheme(): ThemeMode {
  const stored = readStoredTheme();
  if (stored !== null) return stored;
  return currentTheme();
}
