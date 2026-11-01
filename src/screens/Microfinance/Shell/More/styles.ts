import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../res';

export const styles = StyleSheet.create({
  profile: { gap: rs(12) },
  who: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
  whoText: { flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) },
  section: { marginTop: rs(8), gap: rs(8) },
});
