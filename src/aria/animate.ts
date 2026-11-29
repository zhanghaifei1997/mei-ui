/**
 * motion/react-style enter and leave transitions, played with the Web
 * Animations API for `<Transition :css="false">`. Reduced motion skips them.
 */

/** motion's "spring-like" settle that BoardUI uses for summaries and pills. */
export const EASE_SPRING = 'cubic-bezier(0.34, 1.2, 0.64, 1)';
export const EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface SlideOptions {
  /** Pixels the element travels from below. */
  distance?: number;
  duration?: number;
  easing?: string;
  /** Seconds to wait before the entrance; `undefined` skips the entrance entirely. */
  delaySeconds?: number;
  scale?: number;
  blur?: number;
}

type TransitionHook = (element: Element, done: () => void) => void;

function play(element: Element, keyframes: Keyframe[], options: KeyframeAnimationOptions, done: () => void) {
  if (prefersReducedMotion()) {
    done();
    return;
  }
  const animation = (element as HTMLElement).animate(keyframes, options);
  animation.onfinish = done;
}

/** Rises `distance`px into place while fading in and sharpening. */
export function slideIn({ distance = 12, duration = 250, easing = EASE_SPRING, delaySeconds, scale = 1, blur = 0 }: SlideOptions = {}): TransitionHook {
  return (element, done) => {
    if (delaySeconds === undefined) {
      done();
      return;
    }
    play(
      element,
      [
        { opacity: 0, transform: `translateY(${distance}px) scale(${scale})`, filter: `blur(${blur}px)` },
        { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0px)' },
      ],
      { duration, delay: delaySeconds * 1000, easing, fill: 'backwards' },
      done,
    );
  };
}

/** Falls `distance`px while fading out and blurring. */
export function slideOut({ distance = 12, duration = 250, easing = EASE_OUT, scale = 1, blur = 0 }: SlideOptions = {}): TransitionHook {
  return (element, done) => {
    play(
      element,
      [
        { opacity: 1, transform: 'translateY(0) scale(1)', filter: 'blur(0px)' },
        { opacity: 0, transform: `translateY(${distance}px) scale(${scale})`, filter: `blur(${blur}px)` },
      ],
      { duration, easing },
      done,
    );
  };
}

/** Rises into place on enter and on leave (the pickers' date summary). */
export function slideBoth(options: SlideOptions = {}): { onEnter: TransitionHook; onLeave: TransitionHook } {
  const distance = options.distance ?? 12;
  return {
    onEnter: slideIn(options),
    onLeave: slideOut({ ...options, distance: -distance, easing: options.easing ?? EASE_SPRING }),
  };
}
