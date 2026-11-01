import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { motionEnabled } from '../../utils/motion';

/**
 * A soft diagonal light band that glides across the parent every few seconds.
 * Put it inside a card that has `overflow: 'hidden'` and a border radius.
 */
const ShineSweep: React.FC<{ pauseMs?: number }> = ({ pauseMs = 4200 }) => {
  const x = useRef(new Animated.Value(0)).current;
  const [w, setW] = useState(0);

  useEffect(() => {
    if (!motionEnabled() || !w) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(x, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.delay(pauseMs),
        Animated.timing(x, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [w, pauseMs, x]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={e => setW(e.nativeEvent.layout.width)}>
      {w ? (
        <Animated.View
          style={{
            position: 'absolute',
            top: -10,
            bottom: -10,
            width: w * 0.32,
            transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-w * 0.4, w * 1.1] }) }, { skewX: '-18deg' }],
          }}>
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.20)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      ) : null}
    </View>
  );
};

export default ShineSweep;
