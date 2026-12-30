import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  // The inputs carry their own 12px top margin, so the card body needs no flex gap.
  body: { gap: 0, paddingTop: rs(2) },
  note: { marginTop: rs(8) },
});
