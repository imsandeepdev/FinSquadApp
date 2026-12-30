import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(8) },
  due: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', columnGap: rs(4) },
  struck: { textDecorationLine: 'line-through' },
});
