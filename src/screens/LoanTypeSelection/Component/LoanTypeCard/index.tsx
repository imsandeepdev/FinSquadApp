import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { useTheme } from "../../../../utils/provider/themeProvider";
import { ThemeColorType } from "../../../../res/colors/theme.types";
import { getStyles } from "./styles";
import { LoanTypeOption } from "../../types";

interface Props {
  item: LoanTypeOption;
  index: number;
  onPress: () => void;
}

// Badge color carries meaning (speed vs. a requirement), not decoration —
// all three options come straight from the theme, no one-off hex values.
const getBadgeColor = (badgeIcon: string | undefined, themeColor: ThemeColorType) => {
  if (badgeIcon === "flash-outline") return themeColor.successColor;
  if (badgeIcon === "people-outline") return themeColor.secAppColor;
  return themeColor.infoColor;
};

const LoanTypeCard: React.FC<Props> = ({ item, index, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);

  // Two on-brand variants (indigo / purple) alternated by position —
  // replaces the old 7-color unrelated palette with the app's own colors.
  const isAlt = index % 2 === 1;
  const accentColor = isAlt ? themeColor.secAppColor : themeColor.appColor;
  const accentTint = isAlt ? themeColor.secLightAppColor : themeColor.appLightColor;
  const badgeColor = getBadgeColor(item.badgeIcon, themeColor);

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      style={styles.card}
    >
      <View style={[styles.accentBar, { backgroundColor: accentColor }]} />

      <View style={styles.body}>
        <View style={styles.headerRow}>
          <View style={[styles.iconChip, { backgroundColor: accentTint }]}>
            <Ionicons name={item.icon} size={18} color={accentColor} />
          </View>

          <View style={styles.nameWrap}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.amountText} numberOfLines={1}>
              {item.amountRange}
            </Text>
          </View>

          <View style={styles.chevronWrap}>
            <Ionicons name="chevron-forward" size={15} color={themeColor.placeHolder} />
          </View>
        </View>

        <View style={styles.footerRow}>
          {item.rateTenure ? (
            <Text style={styles.rateText} numberOfLines={1}>
              {item.rateTenure}
            </Text>
          ) : null}

          {item.badgeText ? (
            <View style={[styles.badge, { backgroundColor: badgeColor + "1A" }]}>
              {item.badgeIcon ? (
                <Ionicons name={item.badgeIcon} size={11} color={badgeColor} />
              ) : null}

              <Text style={[styles.badgeText, { color: badgeColor }]} numberOfLines={1}>
                {item.badgeText}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default React.memo(LoanTypeCard);
