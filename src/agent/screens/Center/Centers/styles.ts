import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';

export const styles = StyleSheet.create({
  controls: { paddingHorizontal: rs(16), paddingBottom: rs(12), gap: rs(12) },
  // Chips scroll off the right edge; the left gutter is the controls' padding.
  chips: { marginRight: -rs(16) },
  list: { padding: rs(16), paddingTop: rs(4), gap: rs(12) },
});
