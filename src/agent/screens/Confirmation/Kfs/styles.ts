import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(6) },
    nomineeBody: { gap: 0, paddingTop: rs(4) },
    consentRow: { paddingHorizontal: rs(14), paddingVertical: rs(10) },
    consentDivider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: rs(4) },
    tiles: { flexDirection: 'row', gap: rs(8) },
    summary: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    accepted: { alignItems: 'center', justifyContent: 'center', gap: rs(6), backgroundColor: c.background },
    otpError: { marginTop: rs(8) },
    otpHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), marginBottom: rs(10) },
  });
