import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    // The inputs carry their own 12px top margin, so the card bodies need no flex gap.
    body: { gap: 0, paddingTop: rs(2) },
    gps: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: rs(6),
      height: rs(36),
      paddingHorizontal: rs(10),
      borderRadius: rs(8),
      backgroundColor: c.cardColor,
      shadowColor: c.black,
      shadowOpacity: 0.12,
      shadowRadius: 3,
      shadowOffset: { width: 0, height: 1 },
      elevation: 2,
    },
    target: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(12), marginTop: rs(12) },
    stepper: { width: rs(132) },
  });
