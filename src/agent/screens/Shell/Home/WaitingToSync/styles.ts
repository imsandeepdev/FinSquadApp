import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  wrap: { gap: rs(8) },
  flex: { flex: 1 },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(6) },
});
