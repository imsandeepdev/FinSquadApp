import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../res';

export const styles = StyleSheet.create({
  group: { gap: rs(8) },
  info: { flexDirection: 'row', alignItems: 'flex-start', gap: rs(8) },
  infoText: { flex: 1 },
});
