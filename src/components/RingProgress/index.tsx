import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../../utils/provider/themeProvider';
import { ToneName } from '../../res/colors/theme.types';
import { DURATION, EASE_OUT, motionEnabled } from '../../utils/motion';
import { responsiveSize as rs } from '../../res';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface Props {
  /** 0..100 */
  percent: number;
  size?: number;
  stroke?: number;
  tone?: ToneName;
  /** Explicit arc and track colors (e.g. crimson on a graphite card); override `tone`. */
  color?: string;
  trackColor?: string;
  /** Centre content (percent text, icon). */
  children?: React.ReactNode;
}

/** Circular progress that sweeps to its value on mount / change. */
const RingProgress: React.FC<Props> = ({ percent, size = 76, stroke = 8, tone = 'neutral', color, trackColor, children }) => {
  const { theme: { themeColor: c } } = useTheme();
  const px = rs(size);
  const r = (px - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const target = Math.max(0, Math.min(100, percent)) / 100;
  const progress = useRef(new Animated.Value(motionEnabled() ? 0 : target)).current;

  useEffect(() => {
    Animated.timing(progress, { toValue: target, duration: motionEnabled() ? DURATION.count : 0, easing: EASE_OUT, useNativeDriver: false }).start();
  }, [target, progress]);

  return (
    <View style={{ width: px, height: px }}>
      <Svg width={px} height={px} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={px / 2} cy={px / 2} r={r} stroke={trackColor ?? c.surface3} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={px / 2}
          cy={px / 2}
          r={r}
          stroke={color ?? (tone === 'neutral' ? c.primaryLightText : c.tone[tone].solid)}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={progress.interpolate({ inputRange: [0, 1], outputRange: [circumference, 0] })}
        />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>{children}</View>
    </View>
  );
};

export default RingProgress;
