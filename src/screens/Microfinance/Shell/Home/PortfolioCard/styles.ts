import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';

export const styles = StyleSheet.create({
  wrap: { gap: rs(8) },
  flex: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(10) },
  // Two per row: half the width minus half the gap.
  tile: { flexBasis: '47%', flexGrow: 1, gap: rs(4), minHeight: rs(92) },
  value: { fontSize: rs(24), lineHeight: rs(30) },
  disbursed: { flexDirection: 'row', alignItems: 'center', gap: rs(10) },
  offline: { flexDirection: 'row', alignItems: 'center', gap: rs(6), marginTop: rs(8) },
});
