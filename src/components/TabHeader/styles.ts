import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(16), paddingTop: rs(6), paddingBottom: rs(10) },
    tile: { width: rs(40), height: rs(40), borderRadius: rs(12), alignItems: 'center', justifyContent: 'center', backgroundColor: c.appLightColor },
    left: { flex: 1 },
    eyebrow: { color: c.appColor, fontWeight: '700' },
    title: { fontSize: rs(22), lineHeight: rs(28) },
  });
