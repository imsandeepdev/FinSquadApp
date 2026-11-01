import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'center', gap: rs(14) },
    body: { flex: 1, gap: rs(2) },
    bigMoney: { fontSize: rs(28), lineHeight: rs(32), fontWeight: '700' },
    split: { gap: rs(8), marginTop: rs(14), paddingTop: rs(12), borderTopWidth: 1, borderTopColor: c.borderSubtle },
    bar: { flexDirection: 'row', height: rs(10), borderRadius: rs(5), overflow: 'hidden', backgroundColor: c.surface3, gap: 2 },
    seg: { height: '100%' },
    legend: { flexDirection: 'row', gap: rs(8) },
    legendItem: { flex: 1, gap: rs(2) },
    legendHead: { flexDirection: 'row', alignItems: 'center', gap: rs(6) },
    dot: { width: rs(8), height: rs(8), borderRadius: rs(4) },
    vs: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), flexWrap: 'wrap' },
  });
