import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    checksBody: { gap: 0, paddingVertical: rs(4) },
    checkRow: { flexDirection: 'row', alignItems: 'center', gap: rs(12), minHeight: rs(48) },
    checkDivider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    checkLabel: { flex: 1 },
    segment: { width: rs(120) },
    tapHint: { flex: 1 },
    outcome: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) },
    outcomeText: { flex: 1 },
    celebrate: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
    celebrateCard: { alignItems: 'center', gap: rs(2), paddingHorizontal: rs(28), paddingVertical: rs(12), borderRadius: rs(16), borderWidth: 1, borderColor: c.borderColor, backgroundColor: c.cardColor },
  });
