import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  search: { paddingHorizontal: rs(16), paddingBottom: rs(10) },
  // The chip row scrolls to the screen edge, so only the left gutter is padded.
  chips: { paddingLeft: rs(16), paddingBottom: rs(10) },
});
