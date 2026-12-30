import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (_c: ThemeColorType) =>
  StyleSheet.create({
    titleWrap: { flex: 1, gap: rs(4) },
    card: { gap: rs(6) },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) },
    baseline: { flexDirection: 'row', alignItems: 'baseline', gap: rs(8), flexWrap: 'wrap' },
    inline: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    list: { paddingHorizontal: rs(16), paddingBottom: rs(24), gap: rs(8) },
    top: { gap: rs(12), paddingTop: rs(8) },
    section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: rs(8) },
    row: { flexDirection: 'row', gap: rs(12), padding: rs(14) },
    right: { alignItems: 'flex-end', gap: rs(4) },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginTop: rs(6) },
    lastRow: { marginBottom: rs(4) },
    meetings: { gap: rs(8) },
    links: { flexDirection: 'row', gap: rs(10) },
    link: { flex: 1 },
    sectionTitle: { flex: 1 },
  });
