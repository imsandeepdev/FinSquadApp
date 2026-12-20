import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { DarkTheme } from '../../../../../res/colors/DarkTheme';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    hero: { backgroundColor: c.ink, paddingHorizontal: rs(16), paddingTop: rs(8), paddingBottom: rs(12) },
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    greeting: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    texts: { flex: 1 },
    hello: { color: c.appColor, fontWeight: '700' },
    name: { color: c.white, fontSize: rs(20), lineHeight: rs(26), fontWeight: '600' },
    bell: { width: rs(44), height: rs(44), alignItems: 'center', justifyContent: 'center', marginRight: -rs(10) },
    // The header is graphite in both themes, so the dot uses the dark-theme vermilion (not the crimson brand).
    dot: {
      position: 'absolute',
      top: rs(10),
      right: rs(11),
      width: rs(9),
      height: rs(9),
      borderRadius: rs(5),
      borderWidth: 1.5,
      borderColor: c.ink,
      backgroundColor: DarkTheme.themeColor.tone.danger.solid,
    },
    meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(12), marginTop: rs(10) },
    date: { flex: 1, color: c.inkMuted },
  });
