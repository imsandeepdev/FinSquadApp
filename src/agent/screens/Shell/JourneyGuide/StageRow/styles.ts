import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../common/res';
import { ThemeColorType } from '../../../../../common/res/colors/theme.types';

const NODE = rs(40);

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', gap: rs(12) },
    rail: { width: NODE, alignItems: 'center' },
    node: {
      width: NODE,
      height: NODE,
      borderRadius: NODE / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.cardColor,
      borderWidth: 1,
      borderColor: c.borderStrong,
    },
    num: {
      position: 'absolute',
      top: -rs(4),
      right: -rs(4),
      minWidth: rs(18),
      height: rs(18),
      borderRadius: rs(9),
      paddingHorizontal: rs(3),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.ink,
      borderWidth: 2,
      borderColor: c.background,
    },
    numText: { color: c.white, fontSize: rs(9.5), lineHeight: rs(12) },
    line: { flex: 1, width: 2, marginTop: rs(4), marginBottom: rs(4), borderRadius: 1, backgroundColor: c.borderStrong },
    body: { flex: 1, paddingBottom: rs(12) },
    bodyLast: { paddingBottom: 0 },
    card: { gap: rs(8) },
    head: { flexDirection: 'row', alignItems: 'center', gap: rs(8) },
    title: { flex: 1 },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: rs(6) },
  });
