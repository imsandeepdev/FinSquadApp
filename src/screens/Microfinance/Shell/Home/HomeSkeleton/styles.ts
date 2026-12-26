import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';

export const styles = StyleSheet.create({
  wrap: { gap: rs(12) },
  row: { flexDirection: 'row', gap: rs(10) },
  tile: { flex: 1 },
});
