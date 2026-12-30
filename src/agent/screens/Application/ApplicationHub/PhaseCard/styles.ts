import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    head: { flexDirection: 'row', alignItems: 'center', gap: rs(8), paddingHorizontal: rs(14), paddingTop: rs(12), paddingBottom: rs(6) },
    letter: { width: rs(22), height: rs(22), borderRadius: rs(11), backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1 },
    bracket: { flexDirection: 'row', marginLeft: rs(24) },
    rail: { width: rs(3), borderRadius: rs(2), backgroundColor: c.borderStrong, marginVertical: rs(4) },
    rows: { flex: 1 },
    tag: { flexDirection: 'row', alignItems: 'center', gap: rs(4), paddingLeft: rs(11), paddingTop: rs(2), paddingBottom: rs(2) },
  });
