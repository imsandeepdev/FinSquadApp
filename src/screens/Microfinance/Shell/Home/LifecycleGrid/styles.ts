import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: rs(12) },
    item: { width: '20%' },
    cell: { alignItems: 'center', gap: rs(6) },
    tile: {
      width: rs(50),
      height: rs(50),
      borderRadius: rs(12),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.cardColor,
      borderWidth: 1,
      borderColor: c.borderColor,
    },
    step: { position: 'absolute', top: rs(4), left: rs(5), fontSize: rs(10.5), lineHeight: rs(12), fontWeight: '600' },
    badge: {
      position: 'absolute',
      top: -rs(7),
      right: -rs(8),
      minWidth: rs(20),
      height: rs(18),
      paddingHorizontal: rs(5),
      borderRadius: rs(9),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primaryText,
      borderWidth: 2,
      borderColor: c.background,
    },
    badgeText: { color: c.cardColor, fontSize: rs(10.5), lineHeight: rs(13) },
    label: { fontSize: rs(11.5), lineHeight: rs(14), fontWeight: '500', color: c.primaryLightText, textAlign: 'center' },
  });
