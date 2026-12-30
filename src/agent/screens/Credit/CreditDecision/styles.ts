import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

// AppTextInput / AppDropdown bring their own 12px top margin, so the body adds no gap.
export const styles = StyleSheet.create({
  body: { gap: 0, paddingTop: rs(4) },
  segment: { marginTop: rs(12) },
});
