import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(10) },
    divided: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    tile: { width: rs(44), height: rs(44), borderRadius: rs(10), backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
    thumb: { width: '100%', height: '100%' },
    text: { flex: 1, minWidth: 0, gap: rs(2) },
    chip: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: rs(12), marginTop: rs(4) },
    link: { textDecorationLine: 'underline' },
  });
