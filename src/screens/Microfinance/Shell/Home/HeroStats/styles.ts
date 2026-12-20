import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    // Continues the graphite greeting and closes it with round corners.
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      paddingHorizontal: rs(12),
      paddingBottom: rs(12),
      backgroundColor: c.ink,
      borderBottomLeftRadius: rs(20),
      borderBottomRightRadius: rs(20),
    },
    cell: { width: '50%', padding: rs(4) },
    tile: {
      gap: rs(6),
      paddingVertical: rs(10),
      paddingHorizontal: rs(12),
      borderRadius: rs(14),
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.08)',
      backgroundColor: c.ink2,
    },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    icon: { width: rs(30), height: rs(30), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center' },
    value: { color: c.white, fontSize: rs(22), lineHeight: rs(26), fontWeight: '700' },
    label: { color: c.inkMuted },
  });
