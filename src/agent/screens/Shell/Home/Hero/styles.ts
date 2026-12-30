import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { DarkTheme } from '../../../../../common/res/colors/DarkTheme';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    hero: { backgroundColor: c.ink, paddingHorizontal: rs(16), paddingTop: rs(8), paddingBottom: rs(12) },
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    greeting: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    texts: { flex: 1 },
    hello: { color: c.white, opacity: 0.7, fontWeight: '500' },
    name: { color: c.white, fontSize: rs(20), lineHeight: rs(26), fontWeight: '600' },
    bell: { width: rs(44), height: rs(44), alignItems: 'center', justifyContent: 'center', marginRight: -rs(10) },
    // The header is graphite in both themes, so the dot uses the dark-theme vermilion (not the crimson brand).
    bellCount: { position: 'absolute', top: rs(2), right: rs(0), minWidth: rs(18), height: rs(18), borderRadius: rs(9), paddingHorizontal: rs(4), alignItems: 'center', justifyContent: 'center', backgroundColor: c.appColor },
    bellCountText: { color: c.white, fontSize: rs(10), lineHeight: rs(13) },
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
    // Under the greeting: date and branch with small icons, the branch code (or the offline state) as a pill on the right.
    meta: { flexDirection: 'row', alignItems: 'center', gap: rs(12), marginTop: rs(12) },
    metaItem: { flexDirection: 'row', alignItems: 'center', gap: rs(5) },
    // The branch name is the part that may be cut.
    branch: { flex: 1 },
    date: { color: c.inkMuted, flexShrink: 1 },
    // Small pill: a glowing dot and the word, in the tone of the state.
    sync: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingLeft: rs(8), paddingRight: rs(10), paddingVertical: rs(4), borderRadius: rs(999), borderWidth: 1 },
    syncDot: { width: rs(7), height: rs(7), borderRadius: rs(4), shadowOpacity: 0.9, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
  });
