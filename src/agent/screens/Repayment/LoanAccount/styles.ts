import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    terms: { flexDirection: 'row', alignItems: 'center', gap: rs(8), flexWrap: 'wrap' },
    nextDue: { paddingHorizontal: rs(14), paddingVertical: rs(12), borderTopWidth: 1, borderTopColor: c.borderSubtle },
    link: { textDecorationLine: 'underline', textDecorationColor: c.appColor },
    step: { width: rs(28), height: rs(28), borderRadius: rs(14), borderWidth: 1.5, borderColor: c.borderStrong, alignItems: 'center', justifyContent: 'center' },
    scheduleRight: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    quote: { gap: rs(12) },
    followActions: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(8), padding: rs(14) },
  });
