import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: rs(12) },
    col: { flex: 1 },
    // Kit inputs bring their own 12px top margin; everything else lines up with it.
    block: { marginTop: rs(12), gap: rs(6) },
    label: { fontWeight: '500' },
    hint: { flexDirection: 'row', alignItems: 'center', gap: rs(6) },
    balance: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: rs(12),
      paddingVertical: rs(9),
      paddingHorizontal: rs(12),
      borderRadius: rs(8),
      borderWidth: 1,
      backgroundColor: c.tone.warning.bg,
      borderColor: c.tone.warning.border,
    },
  });
