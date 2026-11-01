import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AnimatedNumber, AppIcon, AppText, Card, Eyebrow, ListCard, ListRow, MeterBar, NextStepCard, ScreenLayout, SkeletonList, StatusChip,
} from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatINR } from '../../../../utils/format';
import { useMockLoad } from '../../../../utils/hooks/useMockLoad';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { TODAY } from '../../mock';
import { CASH_IN_HAND, COLLECTED_TODAY, MEETINGS, NEXT_7_DAYS, OVERDUE_LINK } from './const';
import { getStyles } from './styles';

/** Collect tab root (187): today's meetings, cash in hand, overdue shortcut. */
const CollectScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { loading, refreshing, onRefresh } = useMockLoad();
  const percent = Math.round((COLLECTED_TODAY.amount / COLLECTED_TODAY.target) * 100);
  const cashPercent = (CASH_IN_HAND.amount / CASH_IN_HAND.limit) * 100;
  const next = MEETINGS.find(m => m.open);

  const header = (
    <View style={s.header}>
      <View style={s.titleWrap}>
        <Eyebrow>{TODAY.date}</Eyebrow>
        <AppText variant="display">Collect</AppText>
      </View>
      <StatusChip label="Offline ready" tone="success" icon="check" size="sm" />
    </View>
  );

  return (
    <ScreenLayout header={header} onRefresh={onRefresh} refreshing={refreshing}>
      {loading ? (
        <SkeletonList count={3} avatar={false} />
      ) : (
        <>
          {next ? (
            <NextStepCard
              title={`Next meeting · ${next.center} at ${next.time}`}
              description={`Tap to start. ${next.detail}.`}
              onPress={() => navigation.navigate(MFI_ROUTES.CENTER_MEETING)}
            />
          ) : (
            <NextStepCard state="done" title="Today’s meetings are closed" description="Check the next 7 days at the bottom of this page." />
          )}
          <Card style={s.card}>
            <View style={s.between}>
              <AppText variant="caps" tone="muted">Collected today · {COLLECTED_TODAY.centers} centers</AppText>
              <AppText variant="sm" bold num>{percent}%</AppText>
            </View>
            <View style={s.baseline}>
              <AnimatedNumber variant="title" num value={COLLECTED_TODAY.amount} format={formatINR} />
              <AppText variant="sm" tone="muted" num>of {formatINR(COLLECTED_TODAY.target)}</AppText>
            </View>
            <MeterBar percent={percent} />
          </Card>

          <Card padded={false}>
            {MEETINGS.map((m, i) => (
              <ListRow
                key={m.center}
                divider={i > 0}
                leading={<AppText variant="sm" bold num style={s.time}>{m.time}</AppText>}
                title={m.center}
                subtitle={m.detail}
                right={<StatusChip size="sm" {...m.chip} />}
                onPress={m.open ? () => navigation.navigate(MFI_ROUTES.CENTER_MEETING) : () => toast.show('This meeting is already closed', { tone: 'info' })}
              />
            ))}
          </Card>

          <Card style={s.card}>
            <View style={s.between}>
              <View style={s.inline}>
                <AppIcon name="wallet" size={18} color={themeColor.textMuted} />
                <AppText variant="h2">Cash in hand</AppText>
              </View>
              <AppText variant="xs" tone="muted" num>limit {formatINR(CASH_IN_HAND.limit)}</AppText>
            </View>
            <View style={s.baseline}>
              <AppText variant="h" num>{formatINR(CASH_IN_HAND.amount)}</AppText>
              <AppText variant="xs" tone="muted">{CASH_IN_HAND.note}</AppText>
            </View>
            <MeterBar percent={cashPercent} />
          </Card>

          <ListCard
            items={[{ icon: 'alert', tone: 'danger', title: 'Overdue list', subtitle: OVERDUE_LINK, onPress: () => navigation.navigate(MFI_ROUTES.OVERDUE) }]}
          />

          <View style={s.note}>
            <AppIcon name="calendar" size={18} color={themeColor.textMuted} />
            <AppText variant="xs" style={s.noteText}>{NEXT_7_DAYS}</AppText>
          </View>
        </>
      )}
    </ScreenLayout>
  );
};

export default CollectScreen;
