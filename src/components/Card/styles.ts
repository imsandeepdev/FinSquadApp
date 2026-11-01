import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    base: {
      backgroundColor: c.cardColor,
      borderWidth: 1,
      borderColor: c.borderColor,
      borderRadius: rs(12),
      shadowColor: '#111317',
      shadowOpacity: 0.05,
      shadowRadius: 2,
      shadowOffset: { width: 0, height: 1 },
    },
    well: { backgroundColor: c.surface2, shadowOpacity: 0 },
    dashed: { backgroundColor: 'transparent', borderStyle: 'dashed', shadowOpacity: 0 },
    selected: { borderColor: c.primaryText, borderWidth: 1.5 },
    ink: { backgroundColor: c.ink, borderColor: c.ink },
    pressed: { opacity: 0.85 },
  });
