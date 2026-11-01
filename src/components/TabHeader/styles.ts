import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';

export const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: rs(12),
    paddingHorizontal: rs(16),
    paddingTop: rs(8),
    paddingBottom: rs(12),
  },
  left: { flex: 1, gap: rs(2) },
});
