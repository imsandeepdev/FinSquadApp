import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    wrap: { gap: rs(10) },
    flex: { flex: 1 },
    card: { gap: rs(12), padding: rs(14), borderRadius: rs(16), backgroundColor: c.cardColor, borderWidth: 1, borderColor: c.borderColor },
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    tile: { width: rs(44), height: rs(44), borderRadius: rs(13), alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink },
    meet: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingVertical: rs(7), paddingHorizontal: rs(10), borderRadius: rs(10), backgroundColor: c.surface2 },
    meetToday: { backgroundColor: c.primarySoft },
    meetTodayText: { color: c.brandText },
    foot: { flexDirection: 'row', alignItems: 'center', gap: rs(10), paddingTop: rs(12), borderTopWidth: 1, borderTopColor: c.borderColor },
    faces: { flexDirection: 'row' },
    // A ring in the card colour, so overlapping faces stay apart.
    face: { borderRadius: rs(15), borderWidth: 2, borderColor: c.cardColor },
    faceNext: { marginLeft: -rs(10) },
    add: { flexDirection: 'row', alignItems: 'center', gap: rs(4), height: rs(34), paddingHorizontal: rs(12), borderRadius: rs(17), borderWidth: 1, borderColor: c.appColor },
    addText: { color: c.appColor },
    newCard: { flexDirection: 'row', alignItems: 'center', gap: rs(12), padding: rs(12), borderRadius: rs(16), borderWidth: 1, borderStyle: 'dashed', borderColor: c.borderStrong },
    plus: { width: rs(36), height: rs(36), borderRadius: rs(18), alignItems: 'center', justifyContent: 'center', backgroundColor: c.appLightColor },
  });
