import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    titleText: { flex: 1 },
    name: { fontSize: rs(20), lineHeight: rs(26) },
    role: { color: c.primaryLightText, fontWeight: '600' },
    addRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: rs(8),
      paddingHorizontal: rs(14),
      paddingVertical: rs(12),
      borderTopWidth: 1,
      borderTopColor: c.borderSubtle,
    },
    addLabel: { flex: 1 },
    checks: { gap: rs(10) },
    trainingRow: { flexDirection: 'row', gap: rs(6) },
    trainingChip: { flex: 1, alignItems: 'center' },
    grtLine: { color: c.primaryLightText },
    rowRight: { alignItems: 'flex-end', gap: rs(4) },
    remove: { flexDirection: 'row', alignItems: 'center', gap: rs(3), paddingVertical: rs(2) },
    reasons: { gap: rs(10), marginBottom: rs(12) },
  });
