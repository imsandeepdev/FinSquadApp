import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    roleRow: { flexDirection: 'row', alignItems: 'center', gap: rs(10), paddingHorizontal: rs(16), paddingBottom: rs(4) },
    roleNote: { flex: 1 },
    tiles: { flexDirection: 'row', gap: rs(8) },
    tile: { flex: 1, gap: rs(2), paddingVertical: rs(10), paddingHorizontal: rs(12) },
    tileSuccess: { backgroundColor: c.tone.success.bg, borderColor: c.tone.success.border },
    tileWarning: { backgroundColor: c.tone.warning.bg, borderColor: c.tone.warning.border },
    tileCount: { fontSize: rs(24), lineHeight: rs(30) },
    searchRow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    searchGrow: { flex: 1 },
    list: { gap: rs(12) },
    filters: { flexDirection: 'row', gap: rs(8) },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: rs(6),
      height: rs(36),
      paddingHorizontal: rs(12),
      borderRadius: rs(8),
      borderWidth: 1,
      borderColor: c.borderColor,
      backgroundColor: c.cardColor,
    },
    moreRow: { paddingHorizontal: rs(14), paddingVertical: rs(12), borderTopWidth: 1, borderTopColor: c.borderSubtle },
    amountCol: { alignItems: 'flex-end', gap: rs(2) },
  });
