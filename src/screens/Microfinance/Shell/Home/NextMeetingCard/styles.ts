import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

// Translucent white / black layers on the crimson card.
const GLASS = 'rgba(255,255,255,0.14)';

export const SHADE = ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)'];

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: rs(14),
      padding: rs(16),
      borderRadius: rs(14),
      backgroundColor: c.appColor,
      overflow: 'hidden',
      shadowColor: c.black,
      shadowOpacity: 0.18,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
    },
    time: { width: rs(46), height: rs(46), borderRadius: rs(12), backgroundColor: GLASS, alignItems: 'center', justifyContent: 'center' },
    timeText: { color: c.white, fontSize: rs(14), lineHeight: rs(15), fontWeight: '600' },
    meridiem: { color: c.white, fontSize: rs(10), lineHeight: rs(11), opacity: 0.8 },
    body: { flex: 1 },
    title: { color: c.white, fontSize: rs(18), lineHeight: rs(22), fontWeight: '600' },
    sub: { color: c.white, opacity: 0.85 },
  });
