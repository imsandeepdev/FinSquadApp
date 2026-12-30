import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    wrap: { alignItems: 'center', gap: rs(6), paddingTop: rs(4) },
    title: { fontSize: rs(22), lineHeight: rs(28) },
    halo: { width: rs(92), height: rs(92), borderRadius: rs(46), alignItems: 'center', justifyContent: 'center', backgroundColor: c.tone.success.bg, opacity: 0.9, marginBottom: rs(8) },
    ring: { width: rs(72), height: rs(72), borderRadius: rs(36), alignItems: 'center', justifyContent: 'center', backgroundColor: c.tone.success.bg, borderWidth: 1, borderColor: c.tone.success.border },
  });
