import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    // Same rhythm as AppTextInput: 12 above the label, 6 between label and control.
    field: { marginTop: rs(12) },
    // lineHeight matches AppTextInput's own title so mixed rows line up.
    label: { fontWeight: '500', lineHeight: rs(17), color: c.primaryLightText, marginBottom: rs(6) },
    star: { color: c.appColor },
    // AppDropdown / AppDatePicker add their own 12px top margin: take it back under the label.
    pullUp: { marginTop: -rs(12) },
    note: { flexDirection: 'row', alignItems: 'center', gap: rs(6), marginTop: rs(8) },
    noteText: { flex: 1 },
    error: { marginTop: rs(4) },
  });

export const layout = StyleSheet.create({
  // SectionCard body for forms: inputs add their own 12px top margin, so no extra gap.
  body: { gap: 0, paddingTop: rs(8) },
  row: { flexDirection: 'row', gap: rs(12) },
  col: { flex: 1, minWidth: 0 },
});
