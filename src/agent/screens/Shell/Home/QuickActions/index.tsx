import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, CountBadge, IconName, PressableScale } from '../../../../../common/components';
import { ToneName } from '../../../../../common/res/colors/theme.types';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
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
const QuickActions: React.FC<{ items: QuickAction[]; /** More tab: each tile in the soft colour of its tone, with a solid round icon. */ tinted?: boolean }> = ({ items, tinted }) => {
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
              style={[styles.tile, a.primary && styles.tilePrimary, tinted && styles.tileTinted, tinted && { backgroundColor: tint.bg, borderColor: tint.border }]}
              accessibilityRole="button"
              accessibilityLabel={a.badge ? `${a.label}, ${a.badge} waiting` : a.label}
              onPress={a.onPress}>
              <View style={[styles.icon, tinted && styles.iconTinted, { backgroundColor: a.primary ? themeColor.appColor : tinted ? tint.solid : tint.bg }]}>
                <AppIcon name={a.icon} size={tinted ? 16 : 18} color={a.primary || tinted ? themeColor.white : tint.fg} strokeWidth={2} />
                {a.badge ? (
                  <View style={styles.badge}>
                    <CountBadge value={a.badge} />
                  </View>
                ) : null}
              </View>
              <AppText variant="caption" bold numberOfLines={2} align="center" style={[styles.label, a.primary && { color: themeColor.brandText }, tinted && { color: tint.fg }]}>{a.label}</AppText>
            </PressableScale>
          </View>
        );
      })}
    </View>
  );
};

export default QuickActions;
