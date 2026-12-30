import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(10) },
    centered: { alignItems: 'center' },
    divider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    tile: { width: rs(34), height: rs(34), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center' },
    body: { flex: 1, gap: rs(2) },
    actions: { flexDirection: 'row', gap: rs(6), marginTop: rs(6) },
  });
