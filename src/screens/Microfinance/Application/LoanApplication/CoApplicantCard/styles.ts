import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';

export const styles = StyleSheet.create({
  pick: { flexDirection: 'row', alignItems: 'flex-end', gap: rs(10) },
  person: { flexDirection: 'row', alignItems: 'center', gap: rs(12), marginTop: rs(12) },
  contacts: { flexDirection: 'row', gap: rs(12), marginTop: rs(12) },
  contact: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rs(6) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginTop: rs(12) },
  edit: { textDecorationLine: 'underline' },
});
