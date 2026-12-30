import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    // Bleed the scheme rail to the screen edges (ScreenLayout pads 16).
    rail: { marginHorizontal: -rs(16), flexGrow: 0 },
    railContent: { paddingHorizontal: rs(16), gap: rs(10) },
    bigMoney: { fontSize: rs(38), lineHeight: rs(44) },
    limitRow: { flexDirection: 'row', alignItems: 'center', gap: rs(6), marginTop: rs(6) },
    // AppDropdown carries its own 12px top margin; ScreenLayout already adds a 12px gap.
    purpose: { marginTop: -rs(12) },
    insurance: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    insuranceTile: { width: rs(40), height: rs(40), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface3 },
  });
