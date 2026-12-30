import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    ledger: { paddingHorizontal: rs(14) },
    ledgerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(12), paddingVertical: rs(11) },
    ledgerDivider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    meters: { gap: rs(16) },
    tiles: { flexDirection: 'row', gap: rs(8) },
    tile: { flex: 1, gap: rs(2) },
    tileValue: { fontSize: rs(22), lineHeight: rs(28) },
    grow: { flex: 1 },
    pick: { flexDirection: 'row', alignItems: 'center', gap: rs(14) },
    pickIcon: { width: rs(44), height: rs(44), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink },
    radio: { width: rs(24), height: rs(24), borderRadius: rs(12), borderWidth: 2, borderColor: c.ink, alignItems: 'center', justifyContent: 'center' },
    radioDot: { width: rs(12), height: rs(12), borderRadius: rs(6), backgroundColor: c.ink },
  });
