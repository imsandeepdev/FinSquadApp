import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';

export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: rs(20) },
  link: { flexDirection: 'row', alignItems: 'center', gap: rs(2) },
});
