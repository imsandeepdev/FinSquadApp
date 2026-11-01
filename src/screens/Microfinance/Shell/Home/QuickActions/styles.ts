import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: rs(10) },
    tile: {
      flex: 1,
      alignItems: 'center',
      gap: rs(8),
      minHeight: rs(88),
      paddingVertical: rs(12),
      paddingHorizontal: rs(4),
      borderRadius: rs(12),
      backgroundColor: c.cardColor,
      borderWidth: 1,
      borderColor: c.borderColor,
    },
    icon: { width: rs(46), height: rs(46), borderRadius: rs(14), alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface3 },
    badge: { position: 'absolute', top: -rs(6), right: -rs(8) },
  });
