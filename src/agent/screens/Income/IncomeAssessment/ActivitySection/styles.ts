import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (_c: ThemeColorType) =>
  StyleSheet.create({
    detailsBody: { gap: 0, paddingTop: rs(4) },
    fieldRow: { flexDirection: 'row', gap: rs(10) },
    add: { textDecorationLine: 'underline' },
    linesBody: { paddingHorizontal: rs(14), paddingVertical: rs(6) },
  });
