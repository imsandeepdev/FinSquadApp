import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    // 36 box so the crimson halo of the current step does not shift the row text.
    wrap: { width: rs(36), height: rs(36), alignItems: 'center', justifyContent: 'center' },
    halo: { backgroundColor: c.primarySoft2, borderRadius: rs(18) },
    node: { width: rs(30), height: rs(30), borderRadius: rs(15), borderWidth: 1.5, borderColor: c.borderStrong, backgroundColor: c.cardColor, alignItems: 'center', justifyContent: 'center' },
    done: { backgroundColor: c.tone.success.bg, borderColor: c.tone.success.border },
    current: { borderColor: c.appColor, borderWidth: 2 },
    locked: { borderStyle: 'dashed' },
  });
