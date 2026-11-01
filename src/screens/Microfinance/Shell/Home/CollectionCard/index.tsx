import React from 'react';
import { View } from 'react-native';
import { AnimatedNumber, AppText, Card, RingProgress } from '../../../../../components';
import { formatINR } from '../../../../../utils/format';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { COLLECTION } from '../const';
import { getStyles } from './styles';

interface Props {
  offline: boolean;
  onPress: () => void;
}

/** Today's collection: ring + count-up, split by payment mode, collected vs due. Opens the Collect tab. */
const CollectionCard: React.FC<Props> = ({ offline, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const { collected, due, modes } = COLLECTION;
  const percent = Math.round((collected / due) * 100);
  const dot = { cash: themeColor.primaryLightText, upi: themeColor.tone.info.solid, autopay: themeColor.tone.review.solid };
  return (
    <Card padded={14} onPress={onPress}>
      <View style={styles.top}>
        <RingProgress percent={percent} size={72} stroke={7}>
          <AnimatedNumber value={percent} format={n => `${Math.round(n)}%`} variant="sm" bold num />
        </RingProgress>
        <View style={styles.body}>
          <AppText variant="caps" tone="muted">Today’s collection · {COLLECTION.centers} centers</AppText>
          <AnimatedNumber value={collected} format={n => formatINR(Math.round(n))} num style={styles.bigMoney} />
          <AppText variant="sm" tone="muted" num>
            of {formatINR(due)} due{offline ? ' · on this phone' : ''}
          </AppText>
        </View>
      </View>

      <View style={styles.split}>
        <AppText variant="caps" tone="muted">Split by mode</AppText>
        <View style={styles.bar}>
          {modes.map(m => (
            <View key={m.key} style={[styles.seg, { flex: m.amount, backgroundColor: dot[m.key] }]} />
          ))}
          <View style={{ flex: due - collected }} />
        </View>
        <View style={styles.legend}>
          {modes.map(m => (
            <View key={m.key} style={styles.legendItem}>
              <View style={styles.legendHead}>
                <View style={[styles.dot, { backgroundColor: dot[m.key] }]} />
                <AppText variant="xs" tone="muted">{m.label}</AppText>
              </View>
              <AppText variant="sm" bold num>{formatINR(m.amount)}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.vs}>
          <AppText variant="xs" tone="muted">Collected vs due</AppText>
          <AppText variant="xs" bold num>{formatINR(collected)} of {formatINR(due)} · {formatINR(due - collected)} left</AppText>
        </View>
      </View>
    </Card>
  );
};

export default CollectionCard;
