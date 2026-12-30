import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    // Form bodies rely on the inputs' own 12px top margin, so no flex gap.
    body: { gap: 0 },
    tick: { backgroundColor: c.surface2, borderRadius: rs(8), paddingHorizontal: rs(10), paddingVertical: rs(8) },
    hint: { marginTop: rs(10) },
  });
