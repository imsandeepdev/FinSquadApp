import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    wrap: { gap: rs(8) },
    flex: { flex: 1 },
    // Full-bleed: the 16px page gutter is given back so cards slide off the edge, then padded in again.
    scroll: { marginHorizontal: -rs(16) },
    content: { paddingHorizontal: rs(16), gap: rs(10) },
    card: {
      width: rs(224),
      gap: rs(10),
      padding: rs(14),
      borderRadius: rs(16),
      backgroundColor: c.cardColor,
      borderWidth: 1,
      borderColor: c.borderColor,
    },
    top: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(8) },
    next: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingVertical: rs(6), paddingHorizontal: rs(8), borderRadius: rs(10), backgroundColor: c.appLightColor },
    foot: { flexDirection: 'row', alignItems: 'center', gap: rs(10) },
    newCard: { width: rs(150), alignItems: 'center', justifyContent: 'center', gap: rs(6), borderStyle: 'dashed', backgroundColor: 'transparent' },
    plus: { width: rs(40), height: rs(40), borderRadius: rs(20), alignItems: 'center', justifyContent: 'center', backgroundColor: c.appLightColor },
  });
