import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12), padding: rs(12), minHeight: rs(56) },
    flex: { flex: 1 },
    icon: { width: rs(34), height: rs(34), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center', backgroundColor: c.tone.warning.bg },
  });
