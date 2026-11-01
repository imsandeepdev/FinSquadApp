import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    head: { paddingHorizontal: rs(14), paddingTop: rs(12), paddingBottom: rs(2) },
    help: { paddingHorizontal: rs(14), paddingBottom: rs(8) },
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(10), minHeight: rs(60) },
    divider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    taken: { backgroundColor: c.surface2 },
    radio: { width: rs(24), height: rs(24), borderRadius: rs(12), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
    radioOn: { borderColor: c.ink },
    radioOff: { borderColor: c.borderInput },
    dot: { width: rs(12), height: rs(12), borderRadius: rs(6), backgroundColor: c.ink },
    text: { flex: 1 },
    checks: { gap: rs(10) },
  });
