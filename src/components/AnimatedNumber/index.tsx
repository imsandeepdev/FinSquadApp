import React, { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import AppText from '../AppText';
import { DURATION, EASE_OUT, motionEnabled } from '../../utils/motion';
import { formatNumber } from '../../utils/format';

type Props = Omit<React.ComponentProps<typeof AppText>, 'children'> & {
  value: number;
  /** Receives the in-flight number; default = Indian grouping, rounded. */
  format?: (n: number) => string;
  duration?: number;
};

/** Counts up to `value` (and re-counts when it changes). Pass `format` for ₹ / %. */
const AnimatedNumber: React.FC<Props> = ({ value, format = n => formatNumber(Math.round(n)), duration = DURATION.count, ...text }) => {
  const [shown, setShown] = useState(motionEnabled() ? 0 : value);
  const v = useRef(new Animated.Value(motionEnabled() ? 0 : value)).current;

  useEffect(() => {
    if (!motionEnabled()) {
      setShown(value);
      return;
    }
    const id = v.addListener(({ value: n }) => setShown(n));
    Animated.timing(v, { toValue: value, duration, easing: EASE_OUT, useNativeDriver: false }).start();
    return () => v.removeListener(id);
  }, [value, duration, v]);

  return <AppText {...text}>{format(shown)}</AppText>;
};

export default AnimatedNumber;
