import React from 'react';
import { View, StyleSheet } from 'react-native';
import AppText from '../AppText';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

/** Small CAPS label with the crimson dash in front ("— LOAN LIFECYCLE"). */
const Eyebrow: React.FC<{ children: string }> = ({ children }) => {
  const { theme: { themeColor } } = useTheme();
  return (
    <View style={styles.row}>
      <View style={[styles.dash, { backgroundColor: themeColor.appColor }]} />
      <AppText variant="caps" tone="muted">{children}</AppText>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
  dash: { width: rs(14), height: 2, borderRadius: 2 },
});

export default Eyebrow;
