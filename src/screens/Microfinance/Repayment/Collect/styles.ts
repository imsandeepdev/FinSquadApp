import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../res';
import { ThemeColorType } from '../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: rs(12), paddingHorizontal: rs(16), paddingTop: rs(12), paddingBottom: rs(4) },
    titleWrap: { flex: 1, gap: rs(4) },
    card: { gap: rs(6) },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) },
    baseline: { flexDirection: 'row', alignItems: 'baseline', gap: rs(8), flexWrap: 'wrap' },
    inline: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    time: { width: rs(44) },
    note: { flexDirection: 'row', alignItems: 'center', gap: rs(8), paddingHorizontal: rs(2) },
    noteText: { flex: 1, color: c.textMuted },
  });
