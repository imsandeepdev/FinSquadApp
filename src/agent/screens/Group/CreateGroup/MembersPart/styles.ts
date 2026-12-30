import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  allRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(12) },
  allText: { flex: 1 },
  empty: { padding: rs(16) },
});
