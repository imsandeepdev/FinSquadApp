import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const AVATAR = 44;
const GAP = 11;
// Content lines up under the name, after the progress avatar and its gap.
const INDENT = rs(AVATAR + GAP);

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    card: { paddingHorizontal: rs(14), paddingVertical: rs(12), gap: rs(8) },
    top: { flexDirection: 'row', alignItems: 'center', gap: rs(GAP) },
    who: { flex: 1 },
    meta: { flexDirection: 'row', alignItems: 'center', gap: rs(6) },
    link: { textDecorationLine: 'underline', color: c.primaryLightText },
    mid: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: rs(8), paddingLeft: INDENT },
    amount: { flexDirection: 'row', alignItems: 'baseline', gap: rs(5), flexShrink: 1 },
    score: { flexDirection: 'row', alignItems: 'center', gap: rs(6) },
    swatch: { width: rs(8), height: rs(8), borderRadius: rs(2) },
    noScore: { borderWidth: 1.5, borderColor: c.tone.neutral.solid },
    bottom: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: rs(10),
      paddingTop: rs(9),
      paddingLeft: INDENT,
      borderTopWidth: 1,
      borderTopColor: c.borderColor,
      borderStyle: 'dashed',
    },
    step: { height: rs(22), paddingHorizontal: rs(7), borderRadius: rs(4), justifyContent: 'center', backgroundColor: c.surface3 },
    stepText: { fontWeight: '500', color: c.primaryLightText },
    note: { flex: 1, fontWeight: '500', color: c.primaryLightText },
  });
