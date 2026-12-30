import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  fields: { flexDirection: 'row', gap: rs(12) },
  field: { flex: 1 },
  window: { marginTop: rs(-6) },
  rule: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(6) },
  ruleText: { flex: 1 },
});
