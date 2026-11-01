import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../res';
import { ThemeColorType } from '../../../../res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', minHeight: rs(56), paddingHorizontal: rs(8), backgroundColor: c.ink },
    iconBtn: { width: rs(44), height: rs(44), alignItems: 'center', justifyContent: 'center' },
    title: { flex: 1, textAlign: 'center' },
    body: { flex: 1, backgroundColor: c.ink, alignItems: 'center', paddingHorizontal: rs(16), paddingTop: rs(16), gap: rs(20) },
    oval: {
      width: rs(220),
      height: rs(280),
      borderRadius: rs(140),
      borderWidth: 3,
      borderColor: c.tone.success.solid,
      backgroundColor: c.ink2,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'flex-end',
    },
    chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: rs(8) },
    chipPending: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: rs(5),
      height: rs(26),
      paddingHorizontal: rs(9),
      borderRadius: rs(4),
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: c.inkMuted,
    },
    compare: {
      alignSelf: 'stretch',
      gap: rs(10),
      padding: rs(14),
      borderRadius: rs(14),
      borderWidth: 1,
      borderColor: c.borderStrong,
      backgroundColor: c.ink2,
    },
    compareRow: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    score: { flex: 1, alignItems: 'center', gap: rs(3) },
    scoreValue: { fontSize: rs(30), lineHeight: rs(34) },
    scoreOk: { color: c.tone.success.solid },
    muted: { color: c.inkMuted },
    captions: { flexDirection: 'row', justifyContent: 'space-between', gap: rs(8) },
    footer: { gap: rs(8), paddingHorizontal: rs(16), paddingTop: rs(12), backgroundColor: c.ink },
    retake: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: rs(6), paddingVertical: rs(6) },
  });
