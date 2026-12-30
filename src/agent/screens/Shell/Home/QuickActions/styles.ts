import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: rs(8) },
    cell: { flex: 1 },
    // Small white card, thin dark border. Fixed height = padding 10 + icon 36 + gap 6 + two label lines 28 + padding 10 (+ border), so a one-line label is as high as a two-line one.
    tile: {
      height: rs(93),
      alignItems: 'center',
      gap: rs(6),
      paddingVertical: rs(10),
      paddingHorizontal: rs(4),
      borderRadius: rs(14),
      borderWidth: 1,
      borderColor: c.borderStrong,
      backgroundColor: c.cardColor,
      shadowColor: c.ink,
      shadowOpacity: 0.06,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    },
    // The day's main action: crimson border on a soft crimson tint.
    tilePrimary: { borderColor: c.appColor, borderWidth: 1.5, backgroundColor: c.appLightColor },
    // Tinted (More tab): padding 8 + icon 32 + gap 6 + two label lines 28 + padding 8, no shadow on a coloured tile.
    tileTinted: { height: rs(84), paddingVertical: rs(8), borderRadius: rs(16), shadowOpacity: 0, elevation: 0 },
    iconTinted: { width: rs(32), height: rs(32), borderRadius: rs(16) },
    icon: { width: rs(36), height: rs(36), borderRadius: rs(11), alignItems: 'center', justifyContent: 'center' },
    label: { fontSize: rs(11), lineHeight: rs(14) },
    badge: { position: 'absolute', top: -rs(6), right: -rs(8) },
  });
