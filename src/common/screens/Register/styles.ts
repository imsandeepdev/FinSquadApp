import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

/** The graphite header's own pieces; the block itself and its two orbs are Login's (`../Login/styles`). */
export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    back: { width: rs(44), height: rs(44), borderRadius: rs(22), alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
    brand: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    head: { gap: rs(4) },
    // The three steps on one glass strip.
    steps: { flexDirection: 'row', alignItems: 'center', gap: rs(8), paddingHorizontal: rs(10), paddingVertical: rs(8), borderRadius: rs(16), backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' },
    step: { flexDirection: 'row', alignItems: 'center', gap: rs(7) },
    dot: { width: rs(24), height: rs(24), borderRadius: rs(12), alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' },
    dotNow: { backgroundColor: c.appColor },
    dotDone: { backgroundColor: c.tone.success.solid },
    bar: { flex: 1, height: 2, borderRadius: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
    waitRow: { flexDirection: 'row', alignItems: 'center', gap: rs(14) },
    waitIcon: { width: rs(52), height: rs(52), borderRadius: rs(26), alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
    flex: { flex: 1 },
    body: { paddingTop: rs(12), gap: rs(10) },
    card: { gap: rs(2) },
    staff: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    rules: { gap: rs(6), marginTop: rs(4) },
    rule: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    ruleDot: { width: rs(16), height: rs(16), borderRadius: rs(8), alignItems: 'center', justifyContent: 'center', backgroundColor: c.borderInput },
    ruleDotOk: { backgroundColor: c.tone.success.solid },
    otp: { gap: rs(10) },
    resend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  });
