import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: c.overlay, justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: c.cardColor,
      borderTopLeftRadius: rs(16),
      borderTopRightRadius: rs(16),
      width: '100%',
      maxWidth: rs(560),
      alignSelf: 'center',
    },
    grab: { width: rs(40), height: 5, borderRadius: 3, backgroundColor: c.borderStrong, alignSelf: 'center', marginTop: rs(8), marginBottom: rs(4) },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(12), paddingHorizontal: rs(20), paddingTop: rs(8), paddingBottom: rs(4) },
    // The children keep the body's own gap.
    handoff: { gap: rs(12) },
    body: { paddingHorizontal: rs(20), paddingTop: rs(8), paddingBottom: rs(16), gap: rs(12) },
    foot: { paddingHorizontal: rs(20), paddingTop: rs(4), gap: rs(10) },
  });
