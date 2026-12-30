import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  checks: { flexDirection: 'row', flexWrap: 'wrap', rowGap: rs(6), columnGap: rs(10), marginTop: rs(12) },
  check: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: rs(8) },
  card: { gap: rs(10) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(8) },
  rules: { gap: rs(10), marginTop: rs(12) },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(8) },
  flex: { flex: 1 },
});
