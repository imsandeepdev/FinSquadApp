import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

/** Lines and badges on graphite (the panel is graphite in both themes). */
const LINE = 'rgba(255,255,255,0.10)';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    // Continues the graphite greeting and closes it with round corners.
    panel: { backgroundColor: c.ink, paddingHorizontal: rs(16), paddingTop: rs(6), paddingBottom: rs(16), gap: rs(16), borderBottomLeftRadius: rs(20), borderBottomRightRadius: rs(20), overflow: 'hidden' },
    glow: { position: 'absolute', width: rs(240), height: rs(240), borderRadius: rs(120), right: -rs(90), bottom: -rs(120), backgroundColor: 'rgba(200,16,46,0.22)' },
    glowSoft: { position: 'absolute', width: rs(140), height: rs(140), borderRadius: rs(70), left: -rs(60), top: rs(30), backgroundColor: 'rgba(255,255,255,0.04)' },
    head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8) },
    title: { color: c.white, fontSize: rs(17), lineHeight: rs(22), fontWeight: '700' },
    pill: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingHorizontal: rs(12), paddingVertical: rs(6), borderRadius: rs(999), backgroundColor: 'rgba(200,16,46,0.28)', borderWidth: 1, borderColor: 'rgba(200,16,46,0.55)' },
    pillText: { color: c.white },
    // Four small boxes in one row, equal width, the gap between them on the cells.
    row: { flexDirection: 'row', gap: rs(8) },
    cell: { flex: 1 },
    item: { gap: rs(6), padding: rs(10), borderRadius: rs(16), backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: LINE, minHeight: rs(104) },
    itemHot: { backgroundColor: c.appColor, borderColor: 'rgba(255,255,255,0.18)' },
    chipIcon: { width: rs(28), height: rs(28), borderRadius: rs(9), alignItems: 'center', justifyContent: 'center', backgroundColor: c.ink2 },
    chipIconHot: { backgroundColor: 'rgba(255,255,255,0.20)' },
    count: { color: c.white, fontSize: rs(22), lineHeight: rs(26), fontWeight: '800' },
    countCold: { color: c.inkMuted, fontWeight: '700' },
    label: { color: c.inkMuted, fontSize: rs(11), lineHeight: rs(14) },
    labelHot: { color: c.white, fontWeight: '600' },
    strip: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingVertical: rs(10), paddingLeft: rs(14), paddingRight: rs(10), borderRadius: rs(14), borderWidth: 1, borderColor: LINE, backgroundColor: c.ink2 },
    stripText: { flex: 1, gap: rs(2) },
    stripTitle: { color: c.white },
    muted: { color: c.inkMuted },
    start: { flexDirection: 'row', alignItems: 'center', gap: rs(4), minHeight: rs(44), paddingHorizontal: rs(14), borderRadius: rs(10), backgroundColor: c.appColor },
    startText: { color: c.white },
    // One line, never wrapping: small chips that may shrink a little on a narrow phone.
    chips: { flexDirection: 'row', gap: rs(5) },
    chip: { flexShrink: 1, paddingHorizontal: rs(8), paddingVertical: rs(3), borderRadius: rs(999), backgroundColor: c.ink2, borderWidth: 1, borderColor: LINE },
    chipText: { fontSize: rs(11), lineHeight: rs(14) },
    chipHot: { backgroundColor: c.appColor, borderColor: c.appColor },
    chipTextHot: { color: c.white },
  });
