import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { DarkTheme } from '../../../../../res/colors/DarkTheme';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

// Hairlines on the graphite header are translucent white, like the Avatar chrome.
const LINE = 'rgba(255,255,255,0.08)';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      marginTop: rs(14),
      borderWidth: 1,
      borderColor: LINE,
      borderRadius: rs(12),
      backgroundColor: c.ink2,
      overflow: 'hidden',
    },
    cell: { width: '50%', paddingVertical: rs(10), paddingLeft: rs(10), gap: rs(2) },
    right: { borderLeftWidth: 1, borderLeftColor: LINE },
    lower: { borderTopWidth: 1, borderTopColor: LINE },
    label: { color: c.inkMuted, letterSpacing: 0.7 },
    // The header is graphite in both themes, so the amber is always the dark-theme one.
    amber: { color: DarkTheme.themeColor.tone.warning.fg },
    value: { color: c.white, fontSize: rs(22), lineHeight: rs(26), fontWeight: '600' },
  });
