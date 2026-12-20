import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { formatMoney } from '../../../../../utils/format';
import { getStyles } from './styles';

interface Props {
  /** Overdue loans and what is late on them. */
  loans: number;
  amount: number;
  onPress: () => void;
}

/** Customers to call: the ones with an overdue instalment. */
const FollowUps: React.FC<Props> = ({ loans, amount, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <Card padded={false} onPress={onPress}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <AppIcon name="phone" size={18} color={themeColor.tone.warning.fg} />
        </View>
        <View style={styles.flex}>
          <AppText variant="sm" bold>{loans ? `Follow-ups due · ${loans}` : 'No follow-ups due'}</AppText>
          <AppText variant="xs" tone="muted">
            {loans ? <><AppText variant="xs" tone="danger" bold>{formatMoney(amount)} overdue</AppText> · call before the next meeting</> : 'Every instalment so far is paid'}
          </AppText>
        </View>
        <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
      </View>
    </Card>
  );
};

export default FollowUps;
