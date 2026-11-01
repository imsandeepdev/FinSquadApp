import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

/** Same height for every role card, whatever its label (one line is always reserved). */
export const ROLE_CARD_HEIGHT = rs(76);

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    hero: {
      backgroundColor: c.ink,
      borderBottomLeftRadius: rs(28),
      borderBottomRightRadius: rs(28),
      paddingHorizontal: rs(20),
      paddingTop: rs(14),
      paddingBottom: rs(20),
      overflow: 'hidden',
      gap: rs(12),
    },
    heroSlim: { paddingBottom: rs(14) }, // keyboard up: brand bar only
    orbBig: { position: 'absolute', width: rs(240), height: rs(240), borderRadius: rs(120), right: -rs(90), top: -rs(80), backgroundColor: 'rgba(200,16,46,0.20)' },
    orbSmall: { position: 'absolute', width: rs(120), height: rs(120), borderRadius: rs(60), left: -rs(40), bottom: -rs(50), backgroundColor: 'rgba(255,255,255,0.05)' },
    brand: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    brandText: { gap: rs(2) },
    agentRow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    dash: { width: rs(14), height: 2, borderRadius: 2, backgroundColor: c.appColor },
    welcome: { gap: rs(4) },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) },
    chip: { flexDirection: 'row', alignItems: 'center', gap: rs(5), paddingHorizontal: rs(8), paddingVertical: rs(4), borderRadius: rs(999), backgroundColor: 'rgba(255,255,255,0.09)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
    formCard: { gap: rs(0) },
    countdown: { fontSize: rs(22), lineHeight: rs(28), fontWeight: '700' },
    forgot: { flexDirection: 'row', alignItems: 'center', gap: rs(6), paddingHorizontal: rs(2) },
    flex: { flex: 1 },
    demo: { gap: rs(8) },
    roleRow: { flexDirection: 'row', gap: rs(8) },
    roleSlot: { flex: 1 },
    roleCard: { height: ROLE_CARD_HEIGHT, alignItems: 'center', justifyContent: 'flex-start', gap: rs(6), paddingTop: rs(10), paddingHorizontal: rs(4) },
    roleLabel: { height: rs(16), alignSelf: 'stretch', justifyContent: 'center' },
    roleTile: { width: rs(30), height: rs(30), borderRadius: rs(9), alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface3 },
    roleTileOn: { backgroundColor: c.ink },
    roleTick: { position: 'absolute', top: rs(5), right: rs(5) },
    session: { flexDirection: 'row', alignItems: 'center', gap: rs(10) },
    sessionTile: { width: rs(34), height: rs(34), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface3 },
  });
