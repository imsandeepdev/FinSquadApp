import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    note: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    noteText: { flex: 1 },
    card: { gap: rs(6) },
    blocked: { opacity: 0.55, backgroundColor: c.surface2 },
    head: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    name: { flex: 1 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) },
    done: { alignItems: 'center', gap: rs(10), paddingVertical: rs(24) },
  });
