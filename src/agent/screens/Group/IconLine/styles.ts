import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(8) },
  icon: { marginTop: rs(1) },
  text: { flex: 1 },
});
