import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, Card, StatusChip } from '../../../../../components';
import { formatINR } from '../../../../../utils/format';
import { DURATION, enterFrom, timing } from '../../../../../utils/motion';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { WEEK } from '../const';
import { styles, TRACK } from './styles';

const MAX = Math.max(...WEEK.days.map(d => d.amount));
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

/** This week, Mon to Sun, in ₹ thousands: collected so far (today dark) and planned dues (light). */
const WeekChart: React.FC<{ offline: boolean }> = ({ offline }) => {
  const { theme: { themeColor } } = useTheme();
  const total = WEEK.days.reduce((n, d) => n + (d.planned ? 0 : d.amount), 0);
  const delta = Math.round((total / WEEK.lastWeek - 1) * 100);
  const summary = WEEK.days.map(d => `${d.day} ${thousands(d.amount)}`).join(', ');
  return (
    <View style={styles.wrap}>
      <SectionHead title="This week" right="₹ thousands" />
      <Card padded={14}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <AnimatedNumber value={total} format={n => formatINR(Math.round(n))} variant="h" num />
            <AppText variant="xs" tone="muted">collected so far</AppText>
          </View>
          <StatusChip tone={delta >= 0 ? 'success' : 'danger'} icon="trending" size="sm" keepCase label={`${delta >= 0 ? '+' : ''}${delta}% vs last week`} />
        </View>
        <View style={styles.chart} accessible accessibilityLabel={`Collections this week in thousands of rupees: ${summary}`}>
          {WEEK.days.map((d, i) => (
            <View key={d.day} style={styles.col}>
              <AppText variant="caption" num bold={!!d.today} tone={d.planned ? 'subtle' : d.today ? 'default' : 'muted'}>{thousands(d.amount)}</AppText>
              <View style={styles.track}>
                <Bar
                  percent={(d.amount / MAX) * 100}
                  index={i}
                  trackHeight={TRACK}
                  color={d.today ? themeColor.primaryLightText : d.planned ? themeColor.surface3 : themeColor.textSubtle}
                />
              </View>
              <AppText variant="caption" bold={!!d.today} tone={d.today ? 'default' : 'muted'}>{d.day}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.foot}>
          {offline ? <AppIcon name="cloudOff" size={14} color={themeColor.textMuted} /> : null}
          <AppText variant="caption" tone="muted">
            {offline ? 'Offline · last synced numbers' : 'Dark = collected · light = planned dues'}
          </AppText>
        </View>
      </Card>
    </View>
  );
};

export default WeekChart;
