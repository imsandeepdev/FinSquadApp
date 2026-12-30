import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  headText: { flex: 1, minWidth: 0 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: rs(8), marginTop: rs(12) },
  fact: { flexDirection: 'row', alignItems: 'center', gap: rs(6), width: '50%', paddingRight: rs(4) },
  factText: { flex: 1 },
  chain: { marginTop: rs(12) },
});
