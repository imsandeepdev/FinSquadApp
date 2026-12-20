import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppText, Card, RingProgress } from '../../../../../components';
import { formatINR, formatMoney } from '../../../../../utils/format';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { Collections } from '../../../../../reduxSaga/TypeRequest/collectTypes';
import { getStyles } from './styles';

interface Props {
  summary: Collections['summary'];
  offline: boolean;
  onPress: () => void;
}

/** Today's collection: ring + count-up, split by payment mode, collected vs still to collect (today's instalments and what is overdue). Opens the Collect tab. */
const CollectionCard: React.FC<Props> = ({ summary, offline, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const collected = summary.collectedToday;
  const left = summary.dueToday + summary.overdue;
  const percent = collected + left > 0 ? Math.round((collected / (collected + left)) * 100) : 0;
  const modes = [
    { key: 'cash', label: 'Cash', amount: summary.cash },
    { key: 'upi', label: 'UPI', amount: summary.upi },
    { key: 'autopay', label: 'Autopay', amount: summary.autopay },
  ] as const;
  const dot = { cash: themeColor.primaryLightText, upi: themeColor.tone.info.solid, autopay: themeColor.tone.review.solid };
  return (
    <Card padded={14} onPress={onPress}>
      <View style={styles.top}>
        <RingProgress percent={percent} size={72} stroke={7}>
          <AnimatedNumber value={percent} format={n => `${Math.round(n)}%`} variant="sm" bold num />
        </RingProgress>
        <View style={styles.body}>
          <AppText variant="caps" tone="muted">Today’s collection · {summary.receiptsToday} {summary.receiptsToday === 1 ? 'receipt' : 'receipts'}</AppText>
          <AnimatedNumber value={collected} format={n => (n === collected ? formatMoney(n) : formatINR(Math.round(n)))} num style={styles.bigMoney} />
          <AppText variant="sm" tone="muted" num>
            {formatMoney(summary.dueToday)} due today{offline ? ' · last known' : ''}
          </AppText>
        </View>
      </View>

      <View style={styles.split}>
        <AppText variant="caps" tone="muted">Split by mode</AppText>
        <View style={styles.bar}>
          {modes.map(m => (
            <View key={m.key} style={[styles.seg, { flex: m.amount, backgroundColor: dot[m.key] }]} />
          ))}
          <View style={{ flex: left }} />
        </View>
        <View style={styles.legend}>
          {modes.map(m => (
            <View key={m.key} style={styles.legendItem}>
              <View style={styles.legendHead}>
                <View style={[styles.dot, { backgroundColor: dot[m.key] }]} />
                <AppText variant="xs" tone="muted">{m.label}</AppText>
              </View>
              <AppText variant="sm" bold num>{formatMoney(m.amount)}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.vs}>
          <AppText variant="xs" tone="muted">Collected vs due</AppText>
          <AppText variant="xs" bold num>{formatMoney(collected)} · {formatMoney(left)} left</AppText>
        </View>
      </View>
    </Card>
  );
};

export default CollectionCard;
