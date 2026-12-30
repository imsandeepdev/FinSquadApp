import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  segment: { paddingHorizontal: rs(16), paddingBottom: rs(10) },
  search: { paddingHorizontal: rs(16), paddingBottom: rs(12) },
  // The chip row scrolls to the screen edge, so only the left gutter is padded.
  chips: { paddingLeft: rs(16), paddingBottom: rs(10) },
});
