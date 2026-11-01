import React, { useEffect, useRef } from 'react';
import { Animated, StyleProp, ViewStyle } from 'react-native';
import { DURATION, enterFrom, timing } from '../../utils/motion';

interface Props {
  /** Position in a list: later items start a little later (capped). */
  index?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

/** Fade + rise on mount. ScreenLayout wraps its cards in this for a staggered entrance. */
const Reveal: React.FC<Props> = ({ index = 0, distance = 14, style, children }) => {
  const opacity = useRef(new Animated.Value(enterFrom(0))).current;
  const y = useRef(new Animated.Value(enterFrom(distance, 0))).current;
  useEffect(() => {
    const delay = Math.min(index, 8) * 45;
    timing(opacity, 1, { delay, duration: DURATION.base }).start();
    timing(y, 0, { delay, duration: DURATION.slow }).start();
  }, [index, opacity, y]);
  return <Animated.View style={[{ opacity, transform: [{ translateY: y }] }, style]}>{children}</Animated.View>;
};

export default Reveal;
