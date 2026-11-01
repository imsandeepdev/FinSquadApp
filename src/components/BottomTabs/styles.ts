import { StyleSheet } from "react-native";
import { ThemeColorType } from "../../res/colors/theme.types";
import { responsiveSize } from "../../res";

export const getStyles = (c: ThemeColorType) =>
StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: c.cardColor,
    borderTopWidth: 1,
    borderTopColor: c.borderColor,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: responsiveSize(3),
    height: responsiveSize(62),
  },
  indicator: {
    position: 'absolute',
    top: -1,
    width: responsiveSize(28),
    height: 3,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: c.appColor,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: responsiveSize(16),
    height: responsiveSize(16),
    paddingHorizontal: 4,
    borderRadius: responsiveSize(8),
    backgroundColor: c.appColor,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
