import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  who: { flex: 1, gap: rs(2) },
  reason: { flexDirection: 'row', alignItems: 'center', gap: rs(8), borderRadius: rs(6), paddingHorizontal: rs(8), paddingVertical: rs(6), marginTop: rs(10) },
  reasonText: { flex: 1 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: rs(8), marginTop: rs(10) },
});
