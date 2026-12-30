import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    burst: { width: rs(44), height: rs(44), alignItems: 'center', justifyContent: 'center' },
    toast: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    sentBack: { gap: rs(6), borderLeftWidth: rs(4), borderLeftColor: c.tone.warning.solid },
    eyebrow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
  });
