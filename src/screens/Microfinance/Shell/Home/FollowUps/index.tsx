import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { FOLLOW_UPS } from '../const';
import { getStyles } from './styles';

/** Calls the officer promised to make: today's count, overdue one in red text. */
const FollowUps: React.FC<{ onPress: () => void }> = ({ onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <Card padded={false} onPress={onPress}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <AppIcon name="phone" size={18} color={themeColor.tone.warning.fg} />
        </View>
        <View style={styles.flex}>
          <AppText variant="sm" bold>Follow-ups due · {FOLLOW_UPS.today} today</AppText>
          <AppText variant="xs" tone="muted">
            <AppText variant="xs" tone="danger" bold>{FOLLOW_UPS.overdue} overdue</AppText> · next {FOLLOW_UPS.next}
          </AppText>
        </View>
        <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
      </View>
    </Card>
  );
};

export default FollowUps;
