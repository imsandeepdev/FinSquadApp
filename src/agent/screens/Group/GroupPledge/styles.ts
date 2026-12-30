import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    langRow: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    lang: { flex: 1 },
    points: { gap: rs(8) },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) },
    tag: { height: rs(26), paddingHorizontal: rs(8), borderRadius: rs(4), backgroundColor: c.surface3, justifyContent: 'center' },
    tagText: { color: c.primaryLightText },
    photoRow: { flexDirection: 'row', alignItems: 'center', gap: rs(12), padding: rs(12) },
    photoThumb: { width: rs(72), height: rs(56) },
    photoText: { flex: 1 },
    complete: { flexDirection: 'row', alignItems: 'center', gap: rs(4), paddingHorizontal: rs(8) },
    completeText: { flex: 1, gap: rs(2) },
    hint: { textAlign: 'center' },
    hintCount: { color: c.primaryText },
  });
