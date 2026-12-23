import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, CountBadge, IconName, PressableScale } from '../../../../../components';
import { ToneName } from '../../../../../res/colors/theme.types';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { getStyles } from './styles';

export interface QuickAction {
  label: string;
  icon: IconName;
  onPress: () => void;
  /** Small count on the icon (records waiting to sync). */
  badge?: number;
  /** The day's main action: solid brand icon. */
  primary?: boolean;
  /** Icon tint of the others. */
  tone?: ToneName;
}

/** Small shortcut cards with a thin dark border; the day's main one in crimson. The things a field officer starts the day with. */
const QuickActions: React.FC<{ items: QuickAction[] }> = ({ items }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.row}>
      {items.map(a => {
        const tint = themeColor.tone[a.tone ?? 'neutral'];
        return (
          // PressableScale styles its inner view, so the equal width sits on a wrapper.
          <View key={a.label} style={styles.cell}>
            <PressableScale
              style={[styles.tile, a.primary && styles.tilePrimary]}
              accessibilityRole="button"
              accessibilityLabel={a.badge ? `${a.label}, ${a.badge} waiting` : a.label}
              onPress={a.onPress}>
              <View style={[styles.icon, { backgroundColor: a.primary ? themeColor.appColor : tint.bg }]}>
                <AppIcon name={a.icon} size={18} color={a.primary ? themeColor.white : tint.fg} strokeWidth={2} />
                {a.badge ? (
                  <View style={styles.badge}>
                    <CountBadge value={a.badge} />
                  </View>
                ) : null}
              </View>
              <AppText variant="caption" bold numberOfLines={2} align="center" style={[styles.label, a.primary && { color: themeColor.brandText }]}>{a.label}</AppText>
            </PressableScale>
          </View>
        );
      })}
    </View>
  );
};

export default QuickActions;
