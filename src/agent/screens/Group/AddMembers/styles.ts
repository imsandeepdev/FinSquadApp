import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    counter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: rs(12),
      paddingHorizontal: rs(12),
      paddingVertical: rs(10),
      borderRadius: rs(10),
      backgroundColor: c.surface2,
      borderWidth: 1,
      borderColor: c.borderSubtle,
    },
    text: { flex: 1, gap: rs(2) },
    empty: { padding: rs(16) },
    hint: { flexDirection: 'row', alignItems: 'center', gap: rs(6) },
  });
