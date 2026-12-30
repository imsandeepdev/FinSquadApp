import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    meetingHead: { flexDirection: 'row', alignItems: 'center', gap: rs(12) },
    actions: { flexDirection: 'row', gap: rs(10), marginTop: rs(14) },
    action: { flex: 1 },
    testNote: { marginTop: rs(6) },
    tile: { width: rs(38), height: rs(38), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface3 },
    next: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: rs(8), marginTop: rs(12), paddingHorizontal: rs(10), paddingVertical: rs(8), borderRadius: rs(8), backgroundColor: c.surface2 },
    note: { marginTop: rs(6) },
    declaration: { flexDirection: 'row', alignItems: 'center', gap: rs(10), marginTop: rs(12), paddingTop: rs(12), borderTopWidth: 1, borderTopColor: c.borderSubtle },
    members: { gap: rs(3), paddingLeft: rs(62), paddingRight: rs(14), paddingBottom: rs(12) },
    empty: { paddingHorizontal: rs(14), paddingVertical: rs(12) },
    waitHead: { gap: rs(2), paddingHorizontal: rs(14), paddingVertical: rs(12) },
    rowRight: { alignItems: 'flex-end', gap: rs(6) },
    create: { gap: rs(6) },
    call: { width: rs(36), height: rs(36), borderRadius: rs(8), borderWidth: 1, borderColor: c.borderInput, alignItems: 'center', justifyContent: 'center' },
  });
