import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: rs(14) },
  tiles: { flexDirection: 'row', gap: rs(8) },
  tile: { flex: 1, paddingHorizontal: rs(10), paddingVertical: rs(9) },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(10) },
  rules: { gap: rs(8) },
  photos: { flexDirection: 'row', gap: rs(8) },
});
