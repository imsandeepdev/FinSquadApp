import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../res';

export const styles = StyleSheet.create({
  // The inputs carry their own 12px top margin, so the card body needs no flex gap.
  body: { gap: 0, paddingTop: rs(2) },
  aadhaar: { marginTop: rs(12) },
});
