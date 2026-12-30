import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    doc: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    docIcon: { width: rs(52), height: rs(60), borderRadius: rs(8), borderWidth: 1, borderColor: c.borderColor, backgroundColor: c.surface2, alignItems: 'center', justifyContent: 'center' },
    docBadge: { position: 'absolute', right: rs(-4), bottom: rs(-4), backgroundColor: c.ink, borderRadius: rs(4), paddingHorizontal: rs(4), paddingVertical: rs(1) },
    docBadgeText: { fontSize: rs(9), lineHeight: rs(12) },
    docText: { flex: 1, gap: rs(2) },
    viewLink: { borderBottomWidth: 1.5, borderBottomColor: c.primaryText },
  });
