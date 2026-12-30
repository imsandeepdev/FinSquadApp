import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    hero: { backgroundColor: c.ink, paddingHorizontal: rs(16), paddingTop: rs(8), paddingBottom: rs(16) },
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    greeting: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    texts: { flex: 1 },
    hello: { color: c.appColor, fontWeight: '700' },
    name: { color: c.white, fontSize: rs(20), lineHeight: rs(26), fontWeight: '600' },
    bell: { width: rs(40), height: rs(40), alignItems: 'center', justifyContent: 'center', marginRight: -rs(8) },
  });
