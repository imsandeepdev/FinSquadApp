import { AccessibilityInfo, Animated, Easing } from 'react-native';

/**
 * Motion helpers. Animations are built on the core Animated API (native driver
 * where the property allows it) and switch off for users who enabled
 * "Reduce motion", and under jest, so components simply render their final state.
 */
let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then(v => {
    reduceMotion = v;
  })
  .catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', v => {
  reduceMotion = v;
});

const underJest = typeof jest !== 'undefined';
export const motionEnabled = (): boolean => !underJest && !reduceMotion;

/** Decelerating ease used for entrances. */
export const EASE_OUT = Easing.bezier(0.2, 0.8, 0.2, 1);
export const DURATION = { fast: 160, base: 280, slow: 480, count: 800 } as const;

/** Start value for an enter animation: the final value when motion is off. */
export const enterFrom = (from: number, to = 1): number => (motionEnabled() ? from : to);

export const timing = (
  value: Animated.Value,
  toValue: number,
  opts: { duration?: number; delay?: number; native?: boolean; easing?: (t: number) => number } = {},
) =>
  Animated.timing(value, {
    toValue,
    duration: motionEnabled() ? opts.duration ?? DURATION.base : 0,
    delay: motionEnabled() ? opts.delay ?? 0 : 0,
    easing: opts.easing ?? EASE_OUT,
    useNativeDriver: opts.native ?? true,
  });

export const spring = (value: Animated.Value, toValue: number, native = true) =>
  Animated.spring(value, { toValue, useNativeDriver: native, speed: 22, bounciness: 7 });
