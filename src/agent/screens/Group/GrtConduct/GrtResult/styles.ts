import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    hero: { alignItems: 'center', gap: rs(8) },
    halo: {
      width: rs(96),
      height: rs(96),
      borderRadius: rs(48),
      backgroundColor: c.tone.danger.bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ring: {
      width: rs(72),
      height: rs(72),
      borderRadius: rs(36),
      borderWidth: 2,
      borderColor: c.tone.danger.border,
      backgroundColor: c.cardColor,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { fontSize: rs(22), lineHeight: rs(28) },
  });
