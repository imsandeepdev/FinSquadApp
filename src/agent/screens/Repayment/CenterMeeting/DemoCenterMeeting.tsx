import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  ActionBar, AnimatedNumber, AppIcon, AppText, Avatar, Card, EmptyState, ListRow, MeterBar, NextStepCard, RingProgress, ScreenLayout,
  SearchBar, StatusChip,
} from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR } from '../../../../common/utils/format';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { stageProps } from '../../const';
import { MEETING } from '../const';
import { CollectMember } from '../types';
import CollectPayment from '../CollectPayment';
import StatRow from '../StatRow';
import { GROUPS, MemberRow, STARTED, STATUS_CHIP, SUMMARY } from './const';
import { getStyles } from './styles';

const matches = (row: MemberRow, q: string) =>
  [row.member.name, row.member.loanId, row.member.group].some(t => t.toLowerCase().includes(q));

/** Center meeting (188): collection summary, members by group, tap a member to collect. */
const CenterMeetingScreen = () => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const [query, setQuery] = useState('');
  const [sheet, setSheet] = useState<{ open: boolean; member?: CollectMember }>({ open: false });

  const q = query.trim().toLowerCase();
  const groups = GROUPS.map(g => ({ ...g, rows: q ? g.rows.filter(r => matches(r, q)) : g.rows })).filter(
    g => !q || g.rows.length > 0 || g.name.toLowerCase().includes(q),
  );

  return (
    <ScreenLayout
      title={`Collect · ${MEETING.short}`}
      subtitle={`Step 10 of 10 · ${MEETING.startLabel}`}
      stage={stageProps(10)}
      footer={
        <ActionBar
          next="Count cash, then deposit"
          hint={`${SUMMARY.paid} of ${SUMMARY.members} paid`}
          actions={[
            { label: 'Overdue list', onPress: () => navigation.navigate(MFI_ROUTES.OVERDUE) },
            { label: 'Close meeting & deposit', onPress: () => navigation.navigate(MFI_ROUTES.CLOSE_MEETING) },
          ]}
        />
      }>
      <NextStepCard
        title={`Collect from ${SUMMARY.members - SUMMARY.paid} more members`}
        description="Tap a member below to collect. When everyone has paid, close the meeting and deposit the cash."
        progress={{ done: SUMMARY.paid, total: SUMMARY.members, label: `${SUMMARY.paid} of ${SUMMARY.members} paid` }}
      />
      <Card padded={false}>
        <View style={s.summary}>
          <View style={s.top}>
            <RingProgress percent={Math.round((SUMMARY.paid / SUMMARY.members) * 100)} size={64} stroke={7}>
              <AnimatedNumber value={SUMMARY.paid} format={n => `${Math.round(n)}/${SUMMARY.members}`} variant="xs" bold num />
            </RingProgress>
            <View style={s.topText}>
              <AppText variant="caps" tone="muted">Center collection</AppText>
              <View style={s.baseline}>
                <AnimatedNumber variant="title" num value={SUMMARY.collected} format={formatINR} />
                <AppText variant="sm" tone="muted" num>of {formatINR(SUMMARY.due)} due</AppText>
              </View>
              <AppText variant="sm" bold num>{SUMMARY.paid} of {SUMMARY.members} paid</AppText>
            </View>
          </View>
          <MeterBar percent={Math.round((SUMMARY.collected / SUMMARY.due) * 100)} />
        </View>
        <StatRow
          items={[
            { label: 'Attendance', value: `${SUMMARY.attendance} / ${SUMMARY.members}` },
            { label: 'Partial', value: String(SUMMARY.partial) },
            { label: 'Overdue', value: formatINR(SUMMARY.overdue), danger: true },
          ]}
        />
      </Card>

      <View style={s.searchRow}>
        <View style={s.grow}>
          <SearchBar value={query} onChangeText={setQuery} placeholder="Name, loan id or group" />
        </View>
        <StatusChip label={STARTED} tone="success" icon="mapPin" size="sm" keepCase />
      </View>

      {groups.length === 0 ? (
        <EmptyState icon="search" title="No member found" description="Try a name, loan id or group." />
      ) : (
        <Card padded={false} style={s.clip}>
          {groups.map((g, gi) => (
            <View key={g.name} style={gi > 0 && s.groupDivider}>
              <View style={s.groupHead}>
                <AppText variant="caps" tone="muted">{g.name}</AppText>
                <AppText variant="xs" tone="muted" num>{formatINR(g.collected)} of {formatINR(g.due)}</AppText>
              </View>
              {g.rows.map(r => (
                <ListRow
                  key={r.member.loanId}
                  divider
                  leading={<Avatar name={r.member.name} size={36} />}
                  title={r.member.name}
                  subtitle={r.note}
                  onPress={() => setSheet({ open: true, member: r.member })}
                  right={
                    <View style={s.rowRight}>
                      <View style={s.amountCol}>
                        <AppText variant="sm" bold num>{formatINR(r.member.due)}</AppText>
                        <StatusChip size="sm" {...STATUS_CHIP[r.status]} />
                      </View>
                      <AppIcon
                        name={r.present ? 'userCheck' : 'userX'}
                        size={20}
                        color={r.present ? themeColor.tone.success.fg : themeColor.textSubtle}
                      />
                    </View>
                  }
                />
              ))}
            </View>
          ))}
        </Card>
      )}

      <CollectPayment visible={sheet.open} member={sheet.member} onClose={() => setSheet(p => ({ ...p, open: false }))} />
    </ScreenLayout>
  );
};

export default CenterMeetingScreen;
