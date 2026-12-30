import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    bar: {
      backgroundColor: c.cardColor,
      borderTopWidth: 1,
      borderTopColor: c.borderColor,
      paddingHorizontal: rs(16),
      paddingTop: rs(10),
      gap: rs(8),
    },
    next: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: rs(8),
      alignSelf: 'stretch',
      paddingHorizontal: rs(12),
      paddingVertical: rs(7),
      borderRadius: rs(8),
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.borderSubtle,
    },
    nextTag: {
      paddingHorizontal: rs(6),
      paddingVertical: rs(2),
      borderRadius: rs(4),
      backgroundColor: c.primarySoft,
    },
    links: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', columnGap: rs(4) },
    pills: { columnGap: rs(8), rowGap: rs(6) },
    pill: { borderRadius: rs(999), paddingHorizontal: rs(14) },
    row: { flexDirection: 'row', gap: rs(10) },
  });
