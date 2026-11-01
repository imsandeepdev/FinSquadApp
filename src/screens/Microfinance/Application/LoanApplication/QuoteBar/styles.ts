import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    bar: {
      backgroundColor: c.ink,
      borderTopWidth: 1,
      borderTopColor: 'rgba(255,255,255,0.08)',
      paddingHorizontal: rs(16),
      paddingTop: rs(12),
      gap: rs(10),
    },
    top: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: rs(12) },
    right: { flexShrink: 1, alignItems: 'flex-end' },
    muted: { color: c.inkMuted },
    link: { textDecorationLine: 'underline' },
    links: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: rs(10), paddingVertical: rs(2) },
  });
