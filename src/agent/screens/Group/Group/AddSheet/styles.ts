import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';

export const styles = StyleSheet.create({
  filter: { marginVertical: rs(10) },
  off: { opacity: 0.6 },
  below: { gap: rs(6), paddingHorizontal: rs(14), paddingBottom: rs(12) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: rs(8) },
});
