import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  langRow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
  langSwitch: { flex: 1 },
  points: { gap: rs(8) },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(10) },
  pointText: { flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginTop: rs(12) },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) },
  sigHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) },
  sigTitle: { flex: 1 },
  sigBody: { alignItems: 'center', gap: rs(6), paddingTop: rs(8), paddingBottom: rs(4) },
});
