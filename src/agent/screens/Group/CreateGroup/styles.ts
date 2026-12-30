import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  names: { gap: rs(8) },
  done: { alignItems: 'center', gap: rs(12), paddingVertical: rs(48) },
});
