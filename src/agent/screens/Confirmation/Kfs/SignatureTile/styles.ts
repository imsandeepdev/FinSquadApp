import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  tile: { flex: 1, minHeight: rs(104), padding: rs(10), gap: rs(4) },
  head: { flexDirection: 'row', alignItems: 'center', gap: rs(6) },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: rs(4) },
});
