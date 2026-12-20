import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, Card, StatusChip } from '../../../../../components';
import { formatINR, formatMoney } from '../../../../../utils/format';
import { DURATION, enterFrom, timing } from '../../../../../utils/motion';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { Collections } from '../../../../../reduxSaga/TypeRequest/collectTypes';
import { weekAhead } from '../view';
import { styles, TRACK } from './styles';

/** ₹ thousands with one decimal: 36450 -> "36.5". */
const thousands = (n: number) => (n ? String(Math.round(n / 100) / 10) : '–');

/** One bar: grows to its share of the busiest day. Plain Views, no chart library. */
const Bar: React.FC<{ percent: number; index: number; color: string; trackHeight: number }> = ({ percent, index, color, trackHeight }) => {
  const h = useRef(new Animated.Value(enterFrom(0, percent))).current;
  useEffect(() => {
    timing(h, percent, { native: false, delay: index * 50, duration: DURATION.slow }).start();
  }, [h, percent, index]);
  return (
    <Animated.View
      style={{
        width: '100%',
        minHeight: 2,
        borderRadius: 4,
        backgroundColor: color,
        height: h.interpolate({ inputRange: [0, 100], outputRange: [0, trackHeight] }),
      }}
    />
  );
};

/** The next 7 days in ₹ thousands: the instalments that come due, today dark. */
const WeekChart: React.FC<{ collections: Collections; offline: boolean }> = ({ collections, offline }) => {
  const { theme: { themeColor } } = useTheme();
  const days = weekAhead(collections);
  const max = Math.max(...days.map(d => d.amount), 1);
  const total = days.reduce((n, d) => n + d.amount, 0);
  const loans = days.reduce((n, d) => n + d.loans, 0);
  const summary = days.map(d => `${d.day} ${thousands(d.amount)}`).join(', ');
  return (
    <View style={styles.wrap}>
      <SectionHead title="Next 7 days" right="₹ thousands" />
      <Card padded={14}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <AnimatedNumber value={total} format={n => (n === total ? formatMoney(n) : formatINR(Math.round(n)))} variant="h" num />
            <AppText variant="xs" tone="muted">instalments coming due</AppText>
          </View>
          <StatusChip tone="info" icon="calendar" size="sm" keepCase label={`${loans} ${loans === 1 ? 'loan' : 'loans'}`} />
        </View>
        <View style={styles.chart} accessible accessibilityLabel={`Instalments due in the next 7 days in thousands of rupees: ${summary}`}>
          {days.map((d, i) => (
            <View key={d.day} style={styles.col}>
              <AppText variant="caption" num bold={d.today} tone={d.today ? 'default' : 'muted'}>{thousands(d.amount)}</AppText>
              <View style={styles.track}>
                <Bar
                  percent={(d.amount / max) * 100}
                  index={i}
                  trackHeight={TRACK}
                  color={d.today ? themeColor.primaryLightText : themeColor.textSubtle}
                />
              </View>
              <AppText variant="caption" bold={d.today} tone={d.today ? 'default' : 'muted'}>{d.day}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.foot}>
          {offline ? <AppIcon name="cloudOff" size={14} color={themeColor.textMuted} /> : null}
          <AppText variant="caption" tone="muted">
            {offline ? 'Offline · last known numbers' : collections.more > 0 ? `Dark = today · without ${collections.more} more loans` : 'Dark = today · light = the days after'}
          </AppText>
        </View>
      </Card>
    </View>
  );
};

export default WeekChart;
