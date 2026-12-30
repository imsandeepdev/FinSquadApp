import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  wrap: { gap: rs(8) },
  right: { flexDirection: 'row', alignItems: 'center', gap: rs(4) },
  clear: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  flex: { flex: 1 },
});
