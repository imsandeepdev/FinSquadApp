import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  rows: { gap: rs(10) },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(10) },
  rowText: { flex: 1 },
  hint: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(6) },
  hintText: { flexShrink: 1 },
});
