import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  fields: { gap: rs(4) },
  twoCols: { flexDirection: 'row', gap: rs(12) },
  col: { flex: 1 },
  note: { flexDirection: 'row', alignItems: 'center', gap: rs(6) },
});
