import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';

export const sizes = {
  sm: { h: rs(20), font: 10.5, icon: 12, padH: rs(6) },
  md: { h: rs(22), font: 11.5, icon: 13, padH: rs(7) },
  lg: { h: rs(26), font: 12.5, icon: 14, padH: rs(9) },
};

export const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: rs(5),
    borderRadius: rs(4),
    borderWidth: 1,
  },
  dashed: { borderStyle: 'dashed', backgroundColor: 'transparent' },
  dot: { width: rs(6), height: rs(6), borderRadius: rs(3) },
});
