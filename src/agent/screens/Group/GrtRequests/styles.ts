import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  role: { flexDirection: 'row', alignItems: 'center', gap: rs(8), paddingHorizontal: rs(16), paddingBottom: rs(4) },
  roleText: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(8) },
  headText: { flex: 1 },
  slotRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: rs(8), marginTop: rs(10) },
  detail: { flexShrink: 1 },
  actions: { flexDirection: 'row', gap: rs(8), marginTop: rs(12) },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(6) },
  ruleText: { flex: 1 },
});
