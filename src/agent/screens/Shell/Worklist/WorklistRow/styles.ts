import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(9), minHeight: rs(58) },
    divider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    body: { flex: 1 },
    right: { alignItems: 'flex-end', gap: rs(3) },
  });
