import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', borderTopColor: c.borderSubtle },
    cell: { flex: 1, paddingHorizontal: rs(14), paddingVertical: rs(12), gap: rs(4), borderLeftColor: c.borderSubtle },
    danger: { backgroundColor: c.tone.danger.bg },
  });
