import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppText, Card, RingProgress } from '../../../../../common/components';
import { formatINR, formatMoney } from '../../../../../common/utils/format';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { HomeData } from '../../../../../reduxSaga/TypeRequest/home/homeTypes';
import { getStyles } from './styles';

interface Props {
  collection: NonNullable<HomeData['collection']>;
  offline: boolean;
  onPress: () => void;
}

/** Today's collection (74), on graphite with a crimson ring: ring + count-up, split by payment mode, collected of due (due = collected + left). Opens the Collect tab. */
const CollectionCard: React.FC<Props> = ({ collection, offline, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const { collected, left, due } = collection;
  const percent = due > 0 ? Math.round((collected / due) * 100) : 0;
  const modes = [
    { key: 'cash', label: 'Cash', amount: collection.cash },
    { key: 'upi', label: 'UPI', amount: collection.upi },
    { key: 'autopay', label: 'Autopay', amount: collection.autopay },
  ] as const;
  // On graphite: crimson for cash (the money in hand), light for UPI, soft violet for Autopay.
  const dot = { cash: themeColor.appColor, upi: themeColor.inkMuted, autopay: '#8F7BF0' };
  return (
    <Card variant="ink" padded={16} onPress={onPress} style={styles.card}>
      <View pointerEvents="none" style={styles.glow} />
      <View style={styles.top}>
        <RingProgress percent={percent} size={72} stroke={7} color={themeColor.appColor} trackColor="rgba(255,255,255,0.12)">
          <AnimatedNumber value={percent} format={n => `${Math.round(n)}%`} variant="sm" bold num style={styles.white} />
        </RingProgress>
        <View style={styles.body}>
          <AppText variant="caps" style={styles.eyebrow}>Today’s collection</AppText>
          <AnimatedNumber value={collected} format={n => (n === collected ? formatMoney(n) : formatINR(Math.round(n)))} num style={[styles.bigMoney, styles.white]} />
          <AppText variant="sm" num style={styles.muted}>
            of {formatMoney(due)} due today{offline ? ' · last known' : ''}
          </AppText>
        </View>
      </View>

      <View style={styles.split}>
        <AppText variant="caps" style={styles.muted}>Split by mode</AppText>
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
                <AppText variant="xs" style={styles.muted}>{m.label}</AppText>
              </View>
              <AppText variant="sm" bold num style={styles.white}>{formatMoney(m.amount)}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.vs}>
          <AppText variant="xs" style={styles.muted}>Collected vs due</AppText>
          <AppText variant="xs" bold num style={styles.white}>{formatMoney(collected)} · {formatMoney(left)} left</AppText>
        </View>
      </View>
    </Card>
  );
};

export default CollectionCard;
