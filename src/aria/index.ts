/**
 * Behaviour primitives: the Vue counterpart of the React Aria pieces BoardUI's
 * components are built on. Exported for advanced composition (building your
 * own field or overlay on the same wiring), not needed for everyday use.
 */
export { announce } from './announce';
export { useControllable } from './controllable';
export { useFocusRing } from './focus';
export { useHover } from './hover';
export { useOverlayTriggerState } from './overlay-state';
export { OVERLAY_DEFAULTS } from './overlay-state';
export type { OverlayTriggerState, OverlayTriggerStateProps } from './overlay-state';
export { useVisualViewportHeight } from './use-visual-viewport';
export { useFloatingPanel, toFloatingPlacement, sideOf } from './floating';
export type { FloatingPanelOptions, OverlayPlacement, OverlaySide } from './floating';
export { useOverlayMotion } from './motion';
export type { OverlayMotionOptions } from './motion';
export { useContainerOverlay, useIsland, useIslandRoot, usePortalTarget, useRekaPortal, useFloatingAnchor } from './island';
export type {
  IslandContextValue,
  IslandFont,
  IslandPortal,
  IslandRoot,
  IslandRootAttrs,
  IslandRootData,
  IslandTheme,
  IslandThemeMode,
  PortalTarget,
} from './island';
export { isTopOverlay, pushOverlay, removeOverlay } from './overlay-stack';
export { useTextField } from './field';
export type { TextFieldContextValue, TextFieldPropsLike } from './field';
export { FIELD_DEFAULTS } from './field-props';
export type { FieldProps } from './field-props';
export { TOGGLE_DEFAULTS, useToggle } from './toggle';
export type { ToggleOptions, ToggleProps, ToggleState } from './toggle';
export { splitControlAttrs, useToggleControl } from './toggle-control';
export type { ToggleEmits } from './toggle-control';
export { splitTriggerSlot, unwrapElement, withTriggerProps } from './trigger-slot';
export type { TriggerSplit } from './trigger-slot';
export { useOverlayTrigger } from './use-overlay-trigger';
export type { OverlayTrigger } from './use-overlay-trigger';
export { useDismissOnOutsidePress, useTriggerToggle } from '@/utils/dismiss';
export { default as MeiFloatingPanel } from './floating/mei-floating-panel.vue';
export { default as MeiOverlayArrow } from './floating/mei-overlay-arrow.vue';
