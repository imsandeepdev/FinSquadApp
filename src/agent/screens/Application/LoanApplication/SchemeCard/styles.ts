import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    // A horizontal rail keeps a fixed card width, so the third card peeks in.
    card: { width: rs(162), gap: rs(6) },
    closed: { opacity: 0.6 },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    tile: { width: rs(32), height: rs(32), borderRadius: rs(8), alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface3 },
    tileOn: { backgroundColor: c.primaryText },
    radio: { width: rs(22), height: rs(22), borderRadius: rs(11), borderWidth: 1.5, borderColor: c.borderInput, alignItems: 'center', justifyContent: 'center' },
    radioOn: { borderColor: c.primaryText },
    dot: { width: rs(12), height: rs(12), borderRadius: rs(6), backgroundColor: c.primaryText },
  });
