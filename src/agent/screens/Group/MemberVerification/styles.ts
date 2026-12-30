import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    done: { flexDirection: 'row', alignItems: 'center', gap: rs(12), paddingVertical: rs(4) },
    doneText: { flex: 1 },
    row: { gap: rs(8), paddingHorizontal: rs(14), paddingVertical: rs(12) },
    divider: { borderTopWidth: 1, borderTopColor: c.borderSubtle },
    head: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    label: { flex: 1 },
    action: { alignSelf: 'flex-start' },
    photo: { width: rs(150) },
    chip: { alignSelf: 'flex-start' },
  });
