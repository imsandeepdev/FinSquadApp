import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    summary: { paddingHorizontal: rs(14), paddingTop: rs(12), paddingBottom: rs(8), gap: rs(4) },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) },
    counts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: rs(14), rowGap: rs(4), paddingHorizontal: rs(14), paddingVertical: rs(11), borderTopWidth: 1, borderTopColor: c.borderSubtle },
    inline: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    tally: { gap: rs(10) },
    lockNote: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(8), paddingHorizontal: rs(2) },
    lockText: { flex: 1 },
    field: { gap: rs(8) },
    label: { fontWeight: '500' },
    row: { flexDirection: 'row', gap: rs(12) },
    col: { flex: 1 },
    deposited: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(8), flexWrap: 'wrap' },
  });
