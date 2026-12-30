import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

const DOT = 28;
const DOT_COMPACT = 24;

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(10), minHeight: rs(56) },
    rowCompact: { paddingVertical: rs(7), minHeight: rs(40) },
    groups: { gap: rs(12) },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: rs(6), marginTop: rs(3), flexWrap: 'wrap' },
    metaText: { flexShrink: 1 },
    progress: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    divider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    text: { flex: 1 },
    dot: { width: rs(DOT), height: rs(DOT), borderRadius: rs(DOT / 2), borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    dotCompact: { width: rs(DOT_COMPACT), height: rs(DOT_COMPACT), borderRadius: rs(DOT_COMPACT / 2) },
    dotDone: { backgroundColor: c.tone.success.bg, borderColor: c.tone.success.border },
    // The row waiting on the agent right now: the one crimson mark on the card.
    dotCurrent: { backgroundColor: c.cardColor, borderColor: c.appColor, borderWidth: 2 },
    dotPending: { backgroundColor: c.surface2, borderColor: c.borderStrong },
    dotFailed: { backgroundColor: c.tone.danger.bg, borderColor: c.tone.danger.border },
    dotSkip: { backgroundColor: 'transparent', borderColor: c.borderStrong, borderStyle: 'dashed' },
  });
