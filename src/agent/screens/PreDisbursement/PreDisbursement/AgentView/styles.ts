import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    modeGroup: { gap: rs(8) },
    hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(8) },
    bankRow: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    bankTile: { width: rs(52), height: rs(52), borderRadius: rs(10), backgroundColor: c.surface3, alignItems: 'center', justifyContent: 'center' },
    bankText: { flex: 1, gap: rs(2) },
    holder: { marginTop: rs(10) },
    link: { alignSelf: 'flex-start', borderBottomWidth: 1.5, borderBottomColor: c.primaryText },
  });
