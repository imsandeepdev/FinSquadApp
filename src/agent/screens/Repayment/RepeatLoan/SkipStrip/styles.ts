import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    bars: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rs(4) },
    slot: { flex: 1 },
    halo: { flex: 1, padding: 2, marginHorizontal: -2, borderRadius: rs(5), backgroundColor: c.primarySoft2 },
    seg: { height: rs(5), borderRadius: rs(3), backgroundColor: c.borderStrong },
    current: { backgroundColor: c.appColor },
    skipped: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.borderStrong },
  });
