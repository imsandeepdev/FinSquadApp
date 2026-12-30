import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    hero: { gap: rs(12) },
    heroTop: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    // The avatar ring is graphite: it sits on a light disc so it stays readable on the ink card.
    avatar: { backgroundColor: c.cardColor, borderRadius: rs(40), padding: rs(2) },
    heroText: { flex: 1 },
    score: { flexDirection: 'row', alignItems: 'center', gap: rs(4), marginTop: rs(2) },
    scoreDot: { width: rs(10), height: rs(10), borderRadius: rs(2) },
    muted: { color: c.inkMuted },
    bar: { flexDirection: 'row', gap: rs(4) },
    seg: { flex: 1, height: rs(5), borderRadius: rs(3) },
  });
