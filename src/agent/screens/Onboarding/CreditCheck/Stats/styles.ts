import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    strip: { flexDirection: 'row' },
    cell: { flex: 1, paddingHorizontal: rs(14), paddingVertical: rs(12), gap: rs(4) },
    divided: { borderLeftWidth: 1, borderLeftColor: c.borderSubtle },
  });
