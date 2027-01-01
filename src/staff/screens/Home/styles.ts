import { StyleSheet } from 'react-native';
import { ThemeColorType } from '../../../common/res/colors/theme.types';
import { responsiveSize as rs } from '../../../common/res';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    header: { backgroundColor: c.ink, paddingHorizontal: rs(16), paddingTop: rs(10), paddingBottom: rs(18), gap: rs(4), borderBottomLeftRadius: rs(26), borderBottomRightRadius: rs(26), overflow: 'hidden' },
    orbBig: { position: 'absolute', width: rs(220), height: rs(220), borderRadius: rs(110), right: -rs(90), top: rs(24), backgroundColor: 'rgba(200,16,46,0.20)' },
    orbSmall: { position: 'absolute', width: rs(120), height: rs(120), borderRadius: rs(60), left: -rs(50), top: rs(70), backgroundColor: 'rgba(255,255,255,0.04)' },
    state: { flexDirection: 'row', alignItems: 'center', gap: rs(12), marginTop: rs(14), padding: rs(12), borderRadius: rs(18), backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)' },
    stateTile: { width: rs(40), height: rs(40), borderRadius: rs(14), alignItems: 'center', justifyContent: 'center' },
    onInk: { color: c.white },
    muted: { color: c.inkMuted },
    bell: { width: rs(42), height: rs(42), borderRadius: rs(21), alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.10)' },
    bellCount: { position: 'absolute', top: 0, right: 0, minWidth: rs(18), height: rs(18), borderRadius: rs(9), paddingHorizontal: rs(4), alignItems: 'center', justifyContent: 'center', backgroundColor: c.appColor },
    step: { paddingVertical: rs(7) },
    stepLine: { flexDirection: 'row', alignItems: 'center', gap: rs(10) },
    stepLabel: { width: rs(104) },
    stepCount: { minWidth: rs(26), textAlign: 'right' },
    stepMore: { marginLeft: rs(114), marginTop: rs(2) },
    trend: { flexDirection: 'row', alignItems: 'flex-end', gap: rs(8), height: rs(116) },
    trendCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: rs(4) },
    trendBar: { width: '100%', borderRadius: rs(5) },
    bands: { flexDirection: 'row', height: rs(10), borderRadius: rs(5), overflow: 'hidden' },
    fileSum: { flexDirection: 'row', alignItems: 'baseline', gap: rs(6) },
    fileKeys: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: rs(10), flexShrink: 1 },
    fileKey: { flexDirection: 'row', alignItems: 'center', gap: rs(5) },
    fileGroup: { gap: rs(8) },
    // Three tiles a row on any width: each takes a third, less the gaps.
    fileGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(8) },
    fileTile: { flexBasis: '30%', flexGrow: 1, minWidth: rs(92), gap: rs(2), paddingHorizontal: rs(10), paddingVertical: rs(8), borderRadius: rs(14) },
    fileOld: { paddingHorizontal: rs(6), paddingVertical: rs(1), borderRadius: rs(8) },
    boneHero: { borderRadius: rs(22), padding: rs(18), gap: rs(10) },
    boneRow: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    boneLines: { flex: 1, gap: rs(6) },
    ring: { width: rs(40), height: rs(40), borderRadius: rs(20), borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  });
