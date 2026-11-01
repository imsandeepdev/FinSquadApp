import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, CountBadge, IconName, PressableScale } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { getStyles } from './styles';

export interface QuickAction {
  label: string;
  icon: IconName;
  onPress: () => void;
  /** Small count on the icon (records waiting to sync). */
  badge?: number;
}

/** Four big shortcuts: the things a field officer starts the day with. */
const QuickActions: React.FC<{ items: QuickAction[] }> = ({ items }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <View style={styles.row}>
      {items.map(a => (
        <PressableScale
          key={a.label}
          style={styles.tile}
          accessibilityRole="button"
          accessibilityLabel={a.badge ? `${a.label}, ${a.badge} waiting` : a.label}
          onPress={a.onPress}>
          <View style={styles.icon}>
            <AppIcon name={a.icon} size={22} color={themeColor.primaryLightText} />
            {a.badge ? (
              <View style={styles.badge}>
                <CountBadge value={a.badge} />
              </View>
            ) : null}
          </View>
          <AppText variant="xs" bold numberOfLines={1} align="center">{a.label}</AppText>
        </PressableScale>
      ))}
    </View>
  );
};

export default QuickActions;
