import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    box: { borderRadius: rs(12), borderWidth: 1, borderColor: c.borderColor, backgroundColor: c.surface3, overflow: 'hidden' },
    pin: { position: 'absolute', left: '52%', top: '44%', marginLeft: -rs(16), marginTop: -rs(29) },
    left: { position: 'absolute', left: rs(10), bottom: rs(10) },
    right: { position: 'absolute', right: rs(10), bottom: rs(10) },
  });
