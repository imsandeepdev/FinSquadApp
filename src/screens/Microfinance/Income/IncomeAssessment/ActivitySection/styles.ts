import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    detailsBody: { gap: 0, paddingTop: rs(4) },
    fieldRow: { flexDirection: 'row', gap: rs(10) },
    photo: { flexDirection: 'row', alignItems: 'center', gap: rs(12), marginTop: rs(12), padding: rs(8), borderRadius: rs(8), backgroundColor: c.surface2 },
    photoTile: { width: rs(64) },
    linesBody: { paddingHorizontal: rs(14), paddingVertical: rs(6) },
  });
