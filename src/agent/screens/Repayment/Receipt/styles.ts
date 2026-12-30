import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    toast: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(14) },
    // The burst's box is 1.5x its disc; trim the margins so the card keeps its height.
    burst: { marginVertical: -rs(10) },
    grow: { flex: 1 },
    amount: { marginTop: rs(8) },
    head: { alignItems: 'center', gap: rs(2), paddingVertical: rs(14), paddingHorizontal: rs(14) },
    rule: { borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: c.borderColor, paddingVertical: rs(12), paddingHorizontal: rs(14) },
    chips: { flexDirection: 'row', justifyContent: 'center', gap: rs(8), flexWrap: 'wrap' },
  });
