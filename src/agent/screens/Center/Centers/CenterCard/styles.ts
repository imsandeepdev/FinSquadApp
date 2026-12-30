import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(12) },
    tile: { width: rs(32), height: rs(32), borderRadius: rs(8), alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface3 },
    body: { flex: 1 },
    meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: rs(6) },
    code: { textDecorationLine: 'underline' },
    meeting: { marginTop: rs(4), marginLeft: rs(44) },
    bottom: { flexDirection: 'row', alignItems: 'center', marginTop: rs(10), paddingTop: rs(10), gap: rs(10), borderTopWidth: 1, borderTopColor: c.borderSubtle },
  });
