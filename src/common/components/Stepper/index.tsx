import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import AppText from '../AppText';
import AppIcon from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

interface Props {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

/** − 5 + control for counts (household members, target groups). */
const Stepper: React.FC<Props> = ({ value, onChange, min = 0, max = 99, step = 1 }) => {
  const { theme: { themeColor: c } } = useTheme();
  const btn = (name: 'minus' | 'plus', next: number, off: boolean) => (
    <Pressable
      disabled={off}
      onPress={() => onChange(next)}
      style={[styles.btn, { backgroundColor: c.surface3, opacity: off ? 0.4 : 1 }]}>
      <AppIcon name={name} size={20} />
    </Pressable>
  );
  return (
    <View style={[styles.box, { borderColor: c.borderInput, backgroundColor: c.cardColor }]}>
      {btn('minus', Math.max(min, value - step), value <= min)}
      <AppText variant="h2" num style={{ flex: 1, textAlign: 'center' }}>{value}</AppText>
      {btn('plus', Math.min(max, value + step), value >= max)}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', height: rs(48), borderWidth: 1, borderRadius: rs(10), overflow: 'hidden' },
  btn: { width: rs(48), height: '100%', alignItems: 'center', justifyContent: 'center' },
});

export default Stepper;
