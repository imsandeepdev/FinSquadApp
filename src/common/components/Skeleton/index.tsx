import React, { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { Animated, DimensionValue, StyleProp, View, ViewStyle } from 'react-native';
import Card from '../Card';
import { useTheme } from '../../utils/provider/themeProvider';
import { enterFrom, motionEnabled, timing } from '../../utils/motion';
import { responsiveSize as rs } from '../../res';

interface BoneProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Told when bones leave the screen: ScreenLayout gives it, so what takes their place fades in. */
export const BonesContext = createContext<(() => void) | null>(null);

/** A part of a screen (a slot of ScreenLayout, a list, a sheet). When loading bones inside it leave, what takes their place comes in over 200 ms. */
export const Handoff: React.FC<{ children: React.ReactNode; style?: StyleProp<ViewStyle> }> = ({ children, style }) => {
  const o = useRef(new Animated.Value(1)).current;
  // Bones that leave because the whole screen leaves start nothing (a parent's cleanup runs before its children's).
  const here = useRef(true);
  useEffect(() => () => { here.current = false; }, []);
  const gone = useCallback(() => {
    if (!here.current) return;
    o.setValue(enterFrom(0));
    timing(o, 1, { duration: 200 }).start();
  }, [o]);
  return (
    <BonesContext.Provider value={gone}>
      <Animated.View style={[style, { opacity: o }]}>{children}</Animated.View>
    </BonesContext.Provider>
  );
};

/** Pulsing placeholder block shown while data loads. */
export const Skeleton: React.FC<BoneProps> = ({ width = '100%', height = 14, radius = 6, style }) => {
  const { theme: { themeColor: c } } = useTheme();
  const o = useRef(new Animated.Value(motionEnabled() ? 0.45 : 1)).current;
  const gone = useContext(BonesContext);
  useEffect(() => () => gone?.(), [gone]);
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
  return <Animated.View style={[{ width, height: rs(height), borderRadius: rs(radius), backgroundColor: c.skeleton, opacity: o }, style]} />;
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

/** The loading state of a screen about one thing (a file, a person, a form): a head card, a row of figures, a card of lines. */
export const SkeletonDetail: React.FC = () => (
  <View style={{ gap: rs(12) }}>
    <Card style={{ gap: rs(12) }}>
      <Skeleton width="30%" height={10} />
      <Skeleton width="50%" height={28} />
      <Skeleton width="70%" height={12} />
    </Card>
    <Card style={{ flexDirection: 'row', gap: rs(12) }}>
      {[0, 1, 2].map(i => (
        <View key={i} style={{ flex: 1, gap: rs(8), alignItems: 'center' }}>
          <Skeleton width="60%" height={18} />
          <Skeleton width="80%" height={10} />
        </View>
      ))}
    </Card>
    <Card style={{ gap: rs(16) }}>
      {[0, 1, 2, 3].map(i => (
        <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Skeleton width="40%" height={12} />
          <Skeleton width="25%" height={12} />
        </View>
      ))}
    </Card>
  </View>
);

export default Skeleton;
