import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

export const BAR_MAX = rs(64);
export const BAR_MIN = rs(6);

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-end', gap: rs(4) },
    col: { flex: 1, alignItems: 'center', gap: rs(4) },
    count: { color: c.white, fontSize: rs(11), lineHeight: rs(14), fontWeight: '700' },
    bars: { height: BAR_MAX, justifyContent: 'flex-end' },
    bar: { width: rs(10), borderRadius: rs(3) },
    barOn: { backgroundColor: c.white },
    barOff: { backgroundColor: c.inkMuted, opacity: 0.35 },
    step: { color: c.inkMuted, fontSize: rs(10.5), lineHeight: rs(12) },
  });
