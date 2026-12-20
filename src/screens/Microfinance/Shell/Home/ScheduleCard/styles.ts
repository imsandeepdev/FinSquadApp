import { StyleSheet } from 'react-native';
import { responsiveSize as rs } from '../../../../../res';
import { ThemeColorType } from '../../../../../res/colors/theme.types';

const TIME = 44;
const NODE = 18;
const PAD = 14;
const GAP = 10;

export const getStyles = (c: ThemeColorType) =>
  StyleSheet.create({
    wrap: { gap: rs(8) },
    // One vertical rule behind the nodes, from the first node centre to the last.
    line: {
      position: 'absolute',
      left: rs(PAD + TIME + GAP + NODE / 2 - 1),
      top: rs(34),
      bottom: rs(34),
      width: 2,
      backgroundColor: c.borderColor,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: rs(GAP), minHeight: rs(68), paddingHorizontal: rs(PAD), paddingVertical: rs(10) },
    time: { width: rs(TIME) },
    node: { width: rs(NODE), height: rs(NODE), borderRadius: rs(NODE / 2), alignItems: 'center', justifyContent: 'center' },
    nodePassed: { borderWidth: 3, borderColor: c.borderStrong, backgroundColor: c.cardColor },
    nodeOpen: { borderWidth: 3, borderColor: c.tone.info.solid, backgroundColor: c.cardColor },
    body: { flex: 1 },
    empty: { padding: rs(PAD) },
  });
