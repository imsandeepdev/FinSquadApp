import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    summary: { paddingHorizontal: rs(14), paddingTop: rs(12), paddingBottom: rs(8), gap: rs(10) },
    top: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    topText: { flex: 1, gap: rs(2) },
    baseline: { flexDirection: 'row', alignItems: 'baseline', gap: rs(8), flexWrap: 'wrap' },
    grow: { flex: 1 },
    clip: { overflow: 'hidden' },
    groupDivider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    groupHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), paddingHorizontal: rs(14), paddingVertical: rs(11), backgroundColor: c.surface2 },
    amountCol: { alignItems: 'flex-end', gap: rs(3) },
    rowRight: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    marks: { flexDirection: 'row', justifyContent: 'flex-end', gap: rs(8), paddingHorizontal: rs(14), paddingBottom: rs(10) },
    closed: { gap: rs(6) },
    faded: { opacity: 0.45 },
    filter: { marginHorizontal: -rs(16), paddingHorizontal: rs(16) },
    note: { paddingHorizontal: rs(14), paddingBottom: rs(8), marginTop: -rs(4) },
  });
