import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, StyleProp, View, ViewStyle } from 'react-native';
import Card from '../Card';
import { useTheme } from '../../utils/provider/themeProvider';
import { motionEnabled } from '../../utils/motion';
import { responsiveSize as rs } from '../../res';

interface BoneProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Pulsing placeholder block shown while data loads. */
export const Skeleton: React.FC<BoneProps> = ({ width = '100%', height = 14, radius = 6, style }) => {
  const { theme: { themeColor: c } } = useTheme();
  const o = useRef(new Animated.Value(motionEnabled() ? 0.45 : 1)).current;
  useEffect(() => {
    if (!motionEnabled()) {
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(o, { toValue: 0.45, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View style={[{ width, height: rs(height), borderRadius: rs(radius), backgroundColor: c.surface3, opacity: o }, style]} />;
};

/** N list-card placeholders (avatar + two lines + chip): the loading state of every list. */
export const SkeletonList: React.FC<{ count?: number; avatar?: boolean }> = ({ count = 4, avatar = true }) => (
  <View style={{ gap: rs(12) }}>
    {Array.from({ length: count }).map((_, i) => (
      <Card key={i} style={{ gap: rs(12) }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rs(12) }}>
          {avatar ? <Skeleton width={rs(48)} height={48} radius={24} /> : null}
          <View style={{ flex: 1, gap: rs(8) }}>
            <Skeleton width="55%" height={16} />
            <Skeleton width="35%" height={12} />
          </View>
          <Skeleton width={rs(64)} height={22} radius={4} />
        </View>
        <Skeleton height={10} />
      </Card>
    ))}
  </View>
);

export default Skeleton;
