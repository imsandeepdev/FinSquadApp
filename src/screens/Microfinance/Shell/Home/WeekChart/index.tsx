import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { AnimatedNumber, AppIcon, AppText, Card, StatusChip } from '../../../../../components';
import { formatINR, formatMoney } from '../../../../../utils/format';
import { DURATION, enterFrom, timing } from '../../../../../utils/motion';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import SectionHead from '../SectionHead';
import { HomeData } from '../../../../../reduxSaga/TypeRequest/home/homeTypes';
import { dayName } from '../view';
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

/**
 * This week, Monday to Sunday, in ₹ thousands (74 `week`): each bar is what was collected (crimson today, dark before) under what is
 * still owed of that day's instalments (light). The chip is the change against last week up to the same weekday.
 */
const WeekChart: React.FC<{ week: NonNullable<HomeData['week']>; today: string; offline: boolean }> = ({ week, today, offline }) => {
  const { theme: { themeColor } } = useTheme();
  const days = week.days.map(d => ({ ...d, day: dayName(d.date), today: d.date === today, amount: d.collected + d.due }));
  const max = Math.max(...days.map(d => d.amount), 1);
  const summary = days.map(d => `${d.day} ${thousands(d.collected)} collected, ${thousands(d.due)} due`).join('; ');
  const change = week.change;
  return (
    <View style={styles.wrap}>
      <SectionHead title="This week" right="₹ thousands" />
      <Card padded={14}>
        <View style={styles.head}>
          <View style={styles.flex}>
            <AnimatedNumber value={week.collected} format={n => (n === week.collected ? formatMoney(n) : formatINR(Math.round(n)))} variant="h" num />
            <AppText variant="xs" tone="muted">{`collected · last week ${formatMoney(week.lastWeek)} by this day`}</AppText>
          </View>
          {change !== null ? (
            <StatusChip tone={change >= 0 ? 'success' : 'danger'} icon={change >= 0 ? 'trending' : 'alert'} size="sm" keepCase label={`${change >= 0 ? '+' : ''}${change}%`} />
          ) : null}
        </View>
        <View style={styles.chart} accessible accessibilityLabel={`This week in thousands of rupees: ${summary}`}>
          {days.map((d, i) => (
            <View key={d.date} style={styles.col}>
              <AppText variant="caption" num bold={d.today} tone={d.today ? 'default' : 'muted'}>{thousands(d.amount)}</AppText>
              <View style={styles.track}>
                {d.due > 0 ? <Bar percent={(d.due / max) * 100} index={i} trackHeight={TRACK} color={themeColor.borderSubtle} /> : null}
                <Bar percent={(d.collected / max) * 100} index={i} trackHeight={TRACK} color={d.today ? themeColor.appColor : themeColor.ink2} />
              </View>
              <AppText variant="caption" bold={d.today} tone={d.today ? 'default' : 'muted'}>{d.day}</AppText>
            </View>
          ))}
        </View>
        <View style={styles.foot}>
          {offline ? <AppIcon name="cloudOff" size={14} color={themeColor.textMuted} /> : null}
          <AppText variant="caption" tone="muted">{offline ? 'Offline · last known numbers' : 'Dark = collected · light = still due'}</AppText>
        </View>
      </Card>
    </View>
  );
};

export default WeekChart;
