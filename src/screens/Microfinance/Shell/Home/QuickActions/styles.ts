import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: rs(8) },
    cell: { flex: 1 },
    tile: {
      // Room for a two-line label, so all tiles are equally high.
      minHeight: rs(112),
      alignItems: 'center',
      gap: rs(8),
      paddingVertical: rs(12),
      paddingHorizontal: rs(4),
      borderRadius: rs(16),
      borderWidth: 1,
      borderColor: c.borderSubtle,
      backgroundColor: c.cardColor,
      shadowColor: c.ink,
      shadowOpacity: 0.07,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
    },
    icon: { width: rs(44), height: rs(44), borderRadius: rs(14), alignItems: 'center', justifyContent: 'center' },
    badge: { position: 'absolute', top: -rs(6), right: -rs(8) },
  });
