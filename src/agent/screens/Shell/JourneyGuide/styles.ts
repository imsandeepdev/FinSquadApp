import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    hero: { gap: rs(10) },
    heroEyebrow: { color: c.inkMuted },
    heroTitle: { color: c.white },
    total: { flexDirection: 'row', alignItems: 'baseline', gap: rs(8) },
    totalNumber: { color: c.white },
    muted: { color: c.inkMuted },
    funnel: { marginTop: rs(6) },
    legend: { gap: rs(10) },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(8) },
    path: { gap: 0 },
    pathHead: { marginBottom: rs(12) },
  });
