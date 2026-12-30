import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), minHeight: rs(24) },
    title: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    bar: { width: rs(4), height: rs(16), borderRadius: 2, backgroundColor: c.appColor },
    link: { flexDirection: 'row', alignItems: 'center', gap: rs(2) },
    linkText: { color: c.appColor },
  });
