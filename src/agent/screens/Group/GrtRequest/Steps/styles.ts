import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const HALO = rs(40);
export const NODE = rs(30);

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row' },
    step: { flex: 1, alignItems: 'center', gap: rs(6) },
    line: { position: 'absolute', top: HALO / 2 - 1, left: '50%', width: '100%', height: 2, backgroundColor: c.primaryLightText },
    halo: { width: HALO, height: HALO, borderRadius: HALO / 2, alignItems: 'center', justifyContent: 'center' },
    haloCurrent: { backgroundColor: c.primarySoft2 },
    node: { width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center' },
    nodeDone: { backgroundColor: c.primaryLightText },
    nodeCurrent: { backgroundColor: c.cardColor, borderWidth: 3, borderColor: c.appColor },
    number: { color: c.appColor },
  });
