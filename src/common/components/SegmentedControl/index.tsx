import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { motionEnabled, spring } from '../../utils/motion';
import { responsiveSize as rs } from '../../res';

export interface SegmentOption {
  label: string;
  value: string;
}

interface Props {
  options: SegmentOption[];
  value: string;
  onChange: (value: string) => void;
  /** Compact (38) instead of control height (48). */
  small?: boolean;
}

const GAP = 2;

/** Equal-width tabs on a grey track; the white thumb glides to the chosen option. */
const SegmentedControl: React.FC<Props> = ({ options, value, onChange, small }) => {
  const { theme: { themeColor: c } } = useTheme();
  const [inner, setInner] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const idx = Math.max(0, options.findIndex(o => o.value === value));
  const itemW = inner ? (inner - GAP * (options.length - 1)) / options.length : 0;

  useEffect(() => {
    if (!itemW) {
      return;
    }
    const to = idx * (itemW + GAP);
    if (!placed.current || !motionEnabled()) {
      x.setValue(to);
      placed.current = true;
    } else {
      spring(x, to).start();
    }
  }, [idx, itemW, x]);

  return (
    <View style={[styles.track, { height: rs(small ? 38 : 48), backgroundColor: c.surface3, borderColor: c.borderSubtle }]}>
      <View style={styles.items} onLayout={e => setInner(e.nativeEvent.layout.width)}>
        {itemW ? (
          <Animated.View
            style={[
              styles.thumb,
              { width: itemW, backgroundColor: c.cardColor, shadowColor: '#111317', transform: [{ translateX: x }] },
            ]}
          />
        ) : null}
        {options.map(o => {
          const on = o.value === value;
          return (
            <Pressable key={o.value} onPress={() => onChange(o.value)} style={styles.item}>
              <AppText variant="sm" tone={on ? 'default' : 'muted'} bold={on} numberOfLines={1}>{o.label}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  track: { borderRadius: rs(10), borderWidth: 1, padding: 3 },
  items: { flex: 1, flexDirection: 'row', gap: GAP },
  thumb: { position: 'absolute', top: 0, bottom: 0, left: 0, borderRadius: rs(7), shadowOpacity: 0.12, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: rs(4) },
});

export default SegmentedControl;
