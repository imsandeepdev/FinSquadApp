import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

// Mirrors the AppTextInput box (48 high, +91 prefix) so it sits in the same form rhythm.
export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: rs(48),
      borderRadius: rs(10),
      borderWidth: 1,
      borderColor: c.borderInput,
      backgroundColor: c.cardColor,
      overflow: 'hidden',
      paddingRight: rs(10),
    },
    prefix: {
      alignSelf: 'stretch',
      justifyContent: 'center',
      paddingHorizontal: rs(12),
      backgroundColor: c.surface2,
      borderRightWidth: 1,
      borderRightColor: c.borderColor,
    },
    value: { flex: 1, marginHorizontal: rs(12) },
  });
