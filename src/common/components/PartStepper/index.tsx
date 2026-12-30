import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { motionEnabled, spring } from '../../utils/motion';
import { responsiveSize as rs } from '../../res';

interface Props {
  /** Short labels, 3-6 of them: ["Scheme", "People", "Loan use", "Review"]. */
  parts: string[];
  /** 0-based index of the part the user is on. */
  current: number;
  /** Tap a finished part to go back to it. */
  onPress?: (index: number) => void;
}

const NODE = 28;

/** "Part 2 of 4" stepper for long forms: done = graphite tick, current = crimson ring, next = outline. */
const PartStepper: React.FC<Props> = ({ parts, current, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  const fill = useRef(new Animated.Value(current)).current;
  useEffect(() => {
    if (motionEnabled()) {
      spring(fill, current, false).start();
    } else {
      fill.setValue(current);
    }
  }, [current, fill]);
  const lineW = 100 / (parts.length - 1);
  return (
    <View style={styles.wrap}>
      <View style={[styles.railBase, { backgroundColor: c.borderColor, left: `${50 / parts.length}%`, right: `${50 / parts.length}%` }]} />
      <Animated.View
        style={[
          styles.railFill,
          { backgroundColor: c.primaryLightText, left: `${50 / parts.length}%`, width: fill.interpolate({ inputRange: [0, parts.length - 1], outputRange: ['0%', `${lineW * (parts.length - 1) * ((parts.length - 1) / parts.length)}%`] }) },
        ]}
      />
      {parts.map((p, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <Pressable key={p} disabled={!done || !onPress} onPress={() => onPress?.(i)} style={styles.item}>
            <View
              style={[
                styles.node,
                done && { backgroundColor: c.primaryLightText, borderColor: c.primaryLightText },
                now && { borderColor: c.appColor, borderWidth: 3, backgroundColor: c.cardColor },
                !done && !now && { borderColor: c.borderStrong, backgroundColor: c.cardColor },
              ]}>
              {done ? <AppIcon name="check" size={15} color={c.white} strokeWidth={3} /> : <AppText variant="caption" bold num tone={now ? 'default' : 'muted'}>{i + 1}</AppText>}
            </View>
            <AppText variant="caption" bold={now} tone={now ? 'default' : 'muted'} numberOfLines={1} align="center">{p}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row' },
  railBase: { position: 'absolute', top: rs(NODE / 2) - 1, height: 2 },
  railFill: { position: 'absolute', top: rs(NODE / 2) - 1, height: 2 },
  item: { flex: 1, alignItems: 'center', gap: rs(6) },
  node: { width: rs(NODE), height: rs(NODE), borderRadius: rs(NODE / 2), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});

export default PartStepper;
