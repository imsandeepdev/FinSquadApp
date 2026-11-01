import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    box: {
      minWidth: rs(22),
      height: rs(20),
      paddingHorizontal: rs(6),
      borderRadius: rs(4),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface3,
    },
    text: { color: c.primaryLightText },
  });
