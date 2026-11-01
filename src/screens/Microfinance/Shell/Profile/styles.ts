import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../res';

export const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  whoText: { flex: 1 },
  // Lines the chip up under the row title: 14 padding + 40 icon tile + 12 gap.
  productChip: { paddingLeft: rs(66), paddingBottom: rs(12), marginTop: -rs(4) },
  note: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rs(6) },
});
