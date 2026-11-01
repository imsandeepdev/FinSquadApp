import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    head: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: rs(8),
      paddingHorizontal: rs(14),
      paddingVertical: rs(12),
      borderBottomWidth: 1,
      borderBottomColor: c.borderSubtle,
    },
    headNoBorder: { borderBottomWidth: 0 },
    title: { flexDirection: 'row', alignItems: 'center', gap: rs(8), flexShrink: 1 },
    body: { padding: rs(14), gap: rs(12) },
    foot: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: rs(8),
      paddingHorizontal: rs(14),
      paddingVertical: rs(10),
      borderTopWidth: 1,
      borderTopColor: c.borderSubtle,
    },
  });
