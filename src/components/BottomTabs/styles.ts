import { StyleSheet } from "react-native";
import { ThemeColorType } from "../../res/colors/theme.types";
import { responsiveSize } from "../../res";

export const getStyles = (c: ThemeColorType) =>
StyleSheet.create({
  // White sheet with rounded top corners and a soft shadow, no hard line.
  bar: {
    flexDirection: 'row',
    backgroundColor: c.cardColor,
    borderTopLeftRadius: responsiveSize(22),
    borderTopRightRadius: responsiveSize(22),
    paddingTop: responsiveSize(6),
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: responsiveSize(4),
    height: responsiveSize(58),
  },
  iconWrap: {
    width: responsiveSize(58),
    height: responsiveSize(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: responsiveSize(16),
    backgroundColor: c.appLightColor,
  },
  label: { fontSize: 12 },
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
