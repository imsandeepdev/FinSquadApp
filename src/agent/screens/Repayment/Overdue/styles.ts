import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'center', gap: rs(12), padding: rs(14), paddingBottom: rs(10) },
    who: { flex: 1 },
    amount: { alignItems: 'flex-end' },
    detail: { flexDirection: 'row', alignItems: 'center', gap: rs(8), marginHorizontal: rs(14), paddingVertical: rs(10), borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: c.borderColor },
    detailText: { flex: 1 },
    // Buttons line up under the name: card padding + avatar + gap.
    actions: { flexDirection: 'row', gap: rs(8), paddingLeft: rs(14 + 36 + 12), paddingRight: rs(14), paddingBottom: rs(14) },
  });
