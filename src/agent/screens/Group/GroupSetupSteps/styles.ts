import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

const NODE = rs(26);

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    head: { marginBottom: rs(10) },
    row: { flexDirection: 'row' },
    item: { flex: 1, alignItems: 'center', gap: rs(4) },
    rail: { position: 'absolute', top: NODE / 2 - 1, left: '6%', right: '6%', height: 2, backgroundColor: c.borderColor },
    node: { width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center', borderWidth: 2, backgroundColor: c.cardColor, borderColor: c.borderStrong },
    done: { backgroundColor: c.primaryLightText, borderColor: c.primaryLightText },
    now: { borderColor: c.appColor, borderWidth: 3 },
    label: { fontSize: rs(9.5), lineHeight: rs(12) },
    note: { marginTop: rs(10) },
  });
