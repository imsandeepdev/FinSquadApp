import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: rs(2) },
  item: { flex: 1, minWidth: 0, gap: rs(2) },
  sub: { flexDirection: 'row', alignItems: 'center', gap: rs(4) },
});
