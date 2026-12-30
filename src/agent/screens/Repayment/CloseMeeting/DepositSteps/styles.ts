import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

const NODE = 28;

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row' },
    cell: { flex: 1, alignItems: 'center', gap: rs(6) },
    rail: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
    line: { flex: 1, height: 2, backgroundColor: c.borderColor },
    lineDone: { backgroundColor: c.primaryLightText },
    gap: { flex: 1 },
    node: { width: rs(NODE), height: rs(NODE), borderRadius: rs(NODE / 2), alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
    done: { backgroundColor: c.primaryLightText, borderColor: c.primaryLightText },
    current: { backgroundColor: c.cardColor, borderColor: c.appColor, borderWidth: 3 },
    pending: { backgroundColor: c.cardColor, borderColor: c.borderStrong },
    label: { paddingHorizontal: rs(4) },
  });
