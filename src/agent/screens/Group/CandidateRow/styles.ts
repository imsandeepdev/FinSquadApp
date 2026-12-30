import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(12), paddingHorizontal: rs(12), paddingVertical: rs(12), minHeight: rs(64) },
    rowBlocked: { backgroundColor: c.surface2 },
    divider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    box: { width: rs(24), height: rs(24), marginTop: rs(2), borderRadius: rs(6), borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
    boxOn: { backgroundColor: c.ink, borderColor: c.ink },
    boxOff: { backgroundColor: c.cardColor, borderColor: c.borderInput },
    boxBlocked: { backgroundColor: c.surface3, borderColor: c.borderColor },
    text: { flex: 1, gap: rs(2) },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginTop: rs(4) },
    reason: { flexDirection: 'row', alignItems: 'center', gap: rs(6), marginTop: rs(4) },
    reasonText: { flex: 1 },
    link: { color: c.primaryLightText, textDecorationLine: 'underline' },
  });
