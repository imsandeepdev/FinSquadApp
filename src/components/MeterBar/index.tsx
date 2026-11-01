import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useTheme } from '../../utils/provider/themeProvider';
import { ToneName } from '../../res/colors/theme.types';
import { DURATION, EASE_OUT, motionEnabled } from '../../utils/motion';
import { responsiveSize as rs } from '../../res';

interface Props {
  /** 0..100 fill. */
  percent: number;
  tone?: ToneName;
  height?: number;
  /** 0..100 position of a limit marker (income cap, LTV cap, 50 % obligation). */
  capPercent?: number;
}

/** Progress bar with an optional vertical cap marker; the fill animates to its value. */
const MeterBar: React.FC<Props> = ({ percent, tone = 'neutral', height = 8, capPercent }) => {
  const { theme: { themeColor: c } } = useTheme();
  const h = rs(height);
  const target = Math.max(0, Math.min(100, percent));
  const fill = useRef(new Animated.Value(motionEnabled() ? 0 : target)).current;
  useEffect(() => {
    Animated.timing(fill, { toValue: target, duration: motionEnabled() ? DURATION.count : 0, easing: EASE_OUT, useNativeDriver: false }).start();
  }, [target, fill]);
  return (
    <View style={{ height: h + rs(8), justifyContent: 'center' }}>
      <View style={[styles.track, { height: h, backgroundColor: c.surface3, borderRadius: h / 2 }]}>
        <Animated.View
          style={{
            width: fill.interpolate({ inputRange: [0, 100], outputRange: ['0%', '100%'] }),
            height: '100%',
            borderRadius: h / 2,
            backgroundColor: tone === 'neutral' ? c.primaryLightText : c.tone[tone].solid,
          }}
        />
      </View>
      {capPercent !== undefined ? (
        <View style={[styles.cap, { left: `${capPercent}%`, backgroundColor: c.ink, height: h + rs(8) }]} />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  track: { overflow: 'hidden' },
  cap: { position: 'absolute', width: 3, borderRadius: 2, marginLeft: -1 },
});

export default MeterBar;
