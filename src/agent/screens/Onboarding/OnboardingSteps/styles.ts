import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../common/res';
import { ThemeColorType } from '../../../../common/res/colors/theme.types';

export const NODE = 28;
const HALO = NODE + 8;

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    row: { flexDirection: 'row', paddingHorizontal: rs(12), paddingTop: rs(2), paddingBottom: rs(12) },
    step: { flex: 1, alignItems: 'center', gap: rs(2) },
    track: { flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch' },
    line: { flex: 1, height: 2, backgroundColor: c.borderColor },
    lineOn: { backgroundColor: c.primaryLightText },
    lineHidden: { backgroundColor: 'transparent' },
    halo: { width: rs(HALO), height: rs(HALO), borderRadius: rs(HALO / 2), alignItems: 'center', justifyContent: 'center' },
    haloNow: { backgroundColor: c.primarySoft2 },
    haloFailed: { backgroundColor: c.tone.danger.bg },
    node: {
      width: rs(NODE),
      height: rs(NODE),
      borderRadius: rs(NODE / 2),
      borderWidth: 1.5,
      borderColor: c.borderStrong,
      backgroundColor: c.cardColor,
      alignItems: 'center',
      justifyContent: 'center',
    },
    nodeDone: { backgroundColor: c.primaryLightText, borderColor: c.primaryLightText },
    nodeNow: { borderColor: c.appColor, borderWidth: 3 },
    nodeFailed: { borderColor: c.tone.danger.solid, borderWidth: 3, backgroundColor: c.tone.danger.bg },
    label: { paddingHorizontal: rs(1) },
  });
