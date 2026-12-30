import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    header: { backgroundColor: c.ink, paddingHorizontal: rs(16), paddingTop: rs(8), paddingBottom: rs(4) },
    eyebrow: { color: c.appColor, fontWeight: '700' },
    title: { color: c.white },
    hero: { backgroundColor: c.ink, paddingHorizontal: rs(16), paddingTop: rs(14), paddingBottom: rs(22), overflow: 'hidden', borderBottomLeftRadius: rs(20), borderBottomRightRadius: rs(20) },
    // The same orbs as the login screen: one brand look from the first screen on.
    orbBig: { position: 'absolute', width: rs(220), height: rs(220), borderRadius: rs(110), right: -rs(80), top: -rs(90), backgroundColor: 'rgba(200,16,46,0.20)' },
    orbSmall: { position: 'absolute', width: rs(110), height: rs(110), borderRadius: rs(55), left: -rs(36), bottom: -rs(46), backgroundColor: 'rgba(255,255,255,0.05)' },
    who: { flexDirection: 'row', alignItems: 'center', gap: rs(14) },
    ring: { padding: rs(3), borderRadius: rs(40), borderWidth: 2, borderColor: c.appColor },
    whoText: { flex: 1, gap: rs(2) },
    profilePill: { flexDirection: 'row', alignItems: 'center', gap: rs(2), minHeight: rs(36), paddingLeft: rs(12), paddingRight: rs(6), borderRadius: rs(999), backgroundColor: c.white },
    profilePillText: { color: c.ink },
    name: { color: c.white, fontSize: rs(22), lineHeight: rs(28), fontWeight: '700' },
    muted: { color: c.inkMuted },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6), marginTop: rs(14) },
    tag: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingHorizontal: rs(10), paddingVertical: rs(5), borderRadius: rs(999), backgroundColor: c.ink2 },
    tagText: { color: c.white },
    stats: { flexDirection: 'row', marginTop: rs(16), borderRadius: rs(16), backgroundColor: c.ink2 },
    stat: { flex: 1, alignItems: 'center', gap: rs(2), paddingVertical: rs(12) },
    statDivider: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: c.inkMuted },
    statValue: { color: c.white },
    section: { gap: rs(8) },
    footer: { alignItems: 'center', gap: rs(2), paddingTop: rs(8) },
  });
