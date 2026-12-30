import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    flex: { flex: 1 },
    card: { gap: rs(12), padding: rs(14), borderRadius: rs(16), backgroundColor: c.cardColor, borderWidth: 1, borderColor: c.borderColor },
    head: { flexDirection: 'row', alignItems: 'baseline', gap: rs(6) },
    bar: { flexDirection: 'row', gap: rs(3), height: rs(8) },
    // Every stage keeps a small piece, so an empty stage is still seen on the bar.
    piece: { flexGrow: 0, flexBasis: rs(10), borderRadius: rs(4), backgroundColor: c.surface3 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -rs(3), rowGap: rs(6) },
    item: { width: '20%', paddingHorizontal: rs(3) },
    cell: { alignItems: 'center', gap: rs(2), paddingVertical: rs(8), borderRadius: rs(12), borderWidth: 1, borderColor: c.borderColor },
    cellOn: { borderColor: c.borderStrong },
    dot: { width: rs(20), height: rs(20), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface2 },
    // Text colour on card colour: dark circle in the light theme, light circle in the dark one.
    dotOn: { backgroundColor: c.primaryText },
    dotText: { fontSize: rs(10.5), lineHeight: rs(13), color: c.primaryLightText },
    dotTextOn: { color: c.cardColor },
    zero: { color: c.placeHolder },
    label: { fontSize: rs(10.5), lineHeight: rs(13), fontWeight: '500', color: c.primaryLightText, textAlign: 'center' },
  });
