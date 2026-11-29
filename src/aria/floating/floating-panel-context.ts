import type { ComputedRef, InjectionKey, Ref, ShallowRef } from 'vue';
import type { OverlayPlacement } from '@/aria/floating';

/** What a floating panel hands to the MeiOverlayArrow inside it. */
export interface FloatingPanelContextValue {
  placement: Ref<OverlayPlacement>;
  arrowStyle: ComputedRef<Record<string, string | undefined>>;
  arrowElement: ShallowRef<HTMLElement | null>;
  floating: ShallowRef<HTMLElement | null>;
}

export const FloatingPanelKey: InjectionKey<FloatingPanelContextValue> = Symbol('MeiFloatingPanel');
