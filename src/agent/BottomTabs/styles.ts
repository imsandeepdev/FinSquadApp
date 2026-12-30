import { StyleSheet } from "react-native";
import { ThemeColorType } from "../../common/res/colors/theme.types";
import { responsiveSize as rs } from "../../common/res";

/** Icon and name on the white pill: dark in both themes, as the pill is white in both. */
export const ON_PILL = '#111317';
/** Under the bar where the phone has no bottom inset. */
export const MIN_GAP = rs(8);
/** iOS gives 34 pt for the home indicator; the bar may sit this much lower and still clear it. */
export const HOME_INDICATOR_TRIM = 16;

const ITEM_H = rs(50);
const PAD = rs(7);

export const getStyles = (c: ThemeColorType) =>
StyleSheet.create({
  dock: { paddingHorizontal: rs(12), paddingTop: rs(4) },
  // A floating graphite pill, clear of the screen edges; on a tablet it stops growing and stays centred.
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: 520,
    padding: PAD,
    borderRadius: PAD + ITEM_H / 2,
    backgroundColor: c.ink,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#111317',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  // Behind the tabs; its left and width follow the open tab.
  pill: { position: 'absolute', top: PAD, height: ITEM_H, borderRadius: ITEM_H / 2, backgroundColor: c.white },
  // Every closed tab takes an equal share (50 pt high, never under 40 pt wide).
  item: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 40, height: ITEM_H, alignItems: 'center', justifyContent: 'center' },
  // The open tab takes what its name needs; the closed ones share the rest.
  itemOn: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', flexDirection: 'row', gap: rs(7), paddingHorizontal: rs(14) },
  label: { color: ON_PILL },
});
