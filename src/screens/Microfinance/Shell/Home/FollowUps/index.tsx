import React from 'react';
import { View } from 'react-native';
import { AppIcon, AppText, Card } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { formatMoney } from '../../../../../utils/format';
import { getStyles } from './styles';

interface Props {
  /** Overdue customers and what is late on them (74). */
  customers: number;
  amount: number;
  /** Promises for today, and broken ones. */
  promises?: { today: number; broken: number } | null;
  onPress: () => void;
}

/** Customers to call: the ones with an overdue instalment. */
const FollowUps: React.FC<Props> = ({ customers: loans, amount, promises, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <Card padded={false} onPress={onPress}>
      <View style={styles.row}>
        <View style={styles.icon}>
          <AppIcon name="phone" size={18} color={themeColor.appColor} />
        </View>
        <View style={styles.flex}>
          <AppText variant="sm" bold>{loans ? `Follow-ups due · ${loans}` : 'No follow-ups due'}</AppText>
          <AppText variant="xs" tone="muted">
            {loans ? <><AppText variant="xs" tone="danger" bold>{formatMoney(amount)} overdue</AppText>{promises?.broken ? ` · ${promises.broken} broken ${promises.broken === 1 ? 'promise' : 'promises'}` : ''}{promises?.today ? ` · ${promises.today} promised today` : ' · call before the next meeting'}</> : 'Every instalment so far is paid'}
          </AppText>
        </View>
        <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
      </View>
    </Card>
  );
};

export default FollowUps;
