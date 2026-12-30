import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: rs(10), paddingHorizontal: rs(16), paddingBottom: rs(4) },
  roleNote: { flex: 1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  summaryText: { flex: 1 },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(8) },
  noteText: { flex: 1 },
});
