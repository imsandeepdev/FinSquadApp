import { StyleSheet } from "react-native";
import { appSize, responsiveSize } from "../../../../res";
import { ThemeColorType } from "../../../../res/colors/theme.types";

export const getStyles = (themeColor: ThemeColorType) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      backgroundColor: themeColor.cardColor,
      borderRadius: responsiveSize(14),
      marginBottom: responsiveSize(10),
      overflow: "hidden",

      // Proper elevated card — shadow does the definition, no flat border.
      elevation: 3,
      shadowColor: themeColor.black,
      shadowOpacity: 0.08,
      shadowRadius: responsiveSize(8),
      shadowOffset: {
        width: responsiveSize(0),
        height: responsiveSize(3),
      },
    },

    // Slim brand-colored strip on the left — a small, consistent identity
    // marker instead of tinting the whole card a different hue per type.
    accentBar: {
      width: responsiveSize(4),
    },

    body: {
      flex: 1,
      paddingVertical: responsiveSize(11),
      paddingHorizontal: responsiveSize(12),
    },

    headerRow: {
      flexDirection: "row",
      alignItems: "center",
    },

    iconChip: {
      width: responsiveSize(34),
      height: responsiveSize(34),
      borderRadius: responsiveSize(10),
      alignItems: "center",
      justifyContent: "center",
      marginRight: responsiveSize(10),
    },

    nameWrap: {
      flex: 1,
      minWidth: 0,
    },

    name: {
      fontSize: appSize.font_Small,
      fontWeight: "700",
      color: themeColor.appTextColor,
    },

    amountText: {
      fontSize: responsiveSize(12),
      fontWeight: "600",
      color: themeColor.placeHolder,
      marginTop: responsiveSize(1),
    },

    chevronWrap: {
      width: responsiveSize(24),
      height: responsiveSize(24),
      borderRadius: responsiveSize(12),
      backgroundColor: themeColor.surface,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: responsiveSize(6),
    },

    footerRow: {
      marginTop: responsiveSize(8),
    },

    rateText: {
      fontSize: responsiveSize(11),
      color: themeColor.placeHolder,
      marginBottom: responsiveSize(6),
    },

    badge: {
      flexDirection: "row",
      alignItems: "center",
      alignSelf: "flex-start",
      paddingHorizontal: responsiveSize(9),
      paddingVertical: responsiveSize(4),
      borderRadius: responsiveSize(20),
      maxWidth: "100%",
    },

    badgeText: {
      fontSize: responsiveSize(10.5),
      fontWeight: "700",
      marginLeft: responsiveSize(4),
      flexShrink: 1,
    },
  });

export default getStyles;
