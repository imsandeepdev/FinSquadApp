import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';

export const TRACK = rs(84);

export const styles = StyleSheet.create({
  wrap: { gap: rs(8) },
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: rs(8), marginTop: rs(14) },
  col: { flex: 1, alignItems: 'center', gap: rs(4) },
  track: { width: '70%', height: TRACK, justifyContent: 'flex-end' },
  foot: { flexDirection: 'row', alignItems: 'center', gap: rs(6), marginTop: rs(10) },
});
