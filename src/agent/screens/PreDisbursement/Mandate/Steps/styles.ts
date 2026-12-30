import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

const DOT = 32;

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row' },
    step: { flex: 1, alignItems: 'center', gap: rs(6) },
    track: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
    line: { flex: 1, height: 2, backgroundColor: c.borderColor },
    lineDone: { backgroundColor: c.primaryLightText },
    lineHidden: { backgroundColor: 'transparent' },
    dot: { width: rs(DOT), height: rs(DOT), borderRadius: rs(DOT / 2), borderWidth: 1.5, borderColor: c.borderStrong, backgroundColor: c.cardColor, alignItems: 'center', justifyContent: 'center' },
    dotDone: { backgroundColor: c.primaryLightText, borderColor: c.primaryLightText },
    dotCurrent: { borderColor: c.appColor, borderWidth: 2 },
    label: { paddingHorizontal: rs(4) },
  });
