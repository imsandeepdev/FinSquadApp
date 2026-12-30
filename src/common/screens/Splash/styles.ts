import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

export const TRACK_WIDTH = rs(96);
export const FILL_WIDTH = rs(40);

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: c.ink },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: rs(22) },
    tagline: { color: c.inkMuted, letterSpacing: 6 },
    bottom: { alignItems: 'center', gap: rs(14), paddingTop: rs(16) },
    track: { width: TRACK_WIDTH, height: 3, borderRadius: 2, overflow: 'hidden' },
    trackBg: { ...StyleSheet.absoluteFillObject, backgroundColor: c.inkMuted, opacity: 0.25 },
    fill: { width: FILL_WIDTH, height: 3, borderRadius: 2, backgroundColor: c.appColor },
    footer: { color: c.inkMuted },
  });
