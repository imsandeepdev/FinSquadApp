import React, { useCallback } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppText, Avatar, Callout, Card, ListRow, MeterBar, NextStepCard, ScreenLayout, StatusChip,
} from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatMoney } from '../../../../utils/format';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { fromApiDate, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { MeetingMember } from '../../../../reduxSaga/TypeRequest/collect';
import FileGate from '../../Onboarding/FileGate';
import { useCollectApi } from '../../useStageApi';
import { autopayChip } from '../chips';
import StatRow from '../StatRow';
import { MEMBER_CHIP, clock } from './const';
import { getStyles } from './styles';

/**
 * One center's meeting (70): money by group and who came. The center's officer marks present / absent today (71); a tap on a member
 * opens the loan (60), where the money is taken (61). Once everyone is marked the meeting is closed with the cash counted (72).
 */
const ApiCenterMeeting: React.FC<{ centerId: number }> = ({ centerId }) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { dispatch, collect, call } = useCollectApi();
  const read = call('fetchMeeting');
  const marking = call('markAttendance').loading;
  const meeting = collect.meeting?.centerId === centerId ? collect.meeting : null;

  // Again on every return: a payment taken on the loan changes the figures.
  const load = useCallback(() => {
    dispatch(collectRequests.fetchMeeting(centerId));
  }, [dispatch, centerId]);
  useFocusEffect(load);

  const onError = (e: ApiError) => {
    if (!isSessionError(e)) toast.show(e.message, { tone: e.status === 0 ? 'warning' : 'danger' });
  };
  const mark = (members: { customerId: number; present: boolean }[]) =>
    dispatch(collectRequests.markAttendance({ centerId, body: { members } }, { onError }));

  if (!meeting) {
    return <FileGate title="Center meeting" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the meeting" onRetry={load} />;
  }

  const members = meeting.groups.flatMap(g => g.members);
  // Attendance is per person; a customer with two loans has two rows.
  const unmarked = [...new Set(members.filter(m => m.present === null).map(m => m.customerId))];
  const closing = meeting.closing ?? null;
  const short = closing ? closing.cashReceipts - closing.cashCounted : 0;

  const actions: ActionBarAction[] = closing
    ? [{ label: 'Deposit cash', icon: 'wallet', onPress: () => navigation.navigate(MFI_ROUTES.CASH) }]
    : meeting.canClose
    ? [{ label: 'Close meeting', icon: 'lock', onPress: () => navigation.navigate(MFI_ROUTES.CLOSE_MEETING, { centerId }) }]
    : [];

  const toggle = (m: MeetingMember) =>
    meeting.canMark ? (
      <View style={s.marks}>
        <AppButton size="sm" variant={m.present === true ? 'primary' : 'secondary'} title="Present" disabled={marking} onPress={() => mark([{ customerId: m.customerId, present: true }])} />
        <AppButton size="sm" variant={m.present === false ? 'primary' : 'secondary'} title="Absent" disabled={marking} onPress={() => mark([{ customerId: m.customerId, present: false }])} />
      </View>
    ) : null;

  return (
    <ScreenLayout
      title={`Meeting · ${meeting.name}`}
      subtitle={[meeting.code, meeting.nextMeeting ? `${fromApiDate(meeting.nextMeeting.date)} · ${meeting.nextMeeting.time}` : null].filter(Boolean).join(' · ')}
      onRefresh={load}
      refreshing={read.loading}
      footer={actions.length ? <ActionBar actions={actions} /> : undefined}>
      {closing ? (
        <Card style={s.closed}>
          <AppText variant="h2">{`Meeting closed · ${clock(closing.closedAt)}`}</AppText>
          <AppText variant="sm" num>{`Cash counted ${formatMoney(closing.cashCounted)} · receipts ${formatMoney(closing.cashReceipts)}`}</AppText>
          {short !== 0 ? (
            <AppText variant="sm" bold tone="danger" num>{`${formatMoney(Math.abs(short))} ${short > 0 ? 'short' : 'over'}${closing.reason ? ` · ${closing.reason}` : ''}`}</AppText>
          ) : null}
          {Object.keys(closing.denominations ?? {}).length ? (
            <AppText variant="xs" tone="muted" num>
              {Object.entries(closing.denominations).filter(([, n]) => n).map(([k, n]) => (k === 'coins' ? `coins ${formatMoney(n)}` : `₹${k} × ${n}`)).join(' · ')}
            </AppText>
          ) : null}
          {closing.late.count > 0 ? (
            <AppText variant="sm" tone="muted" num>{`Late collection: ${closing.late.count} · ${formatMoney(closing.late.amount)}`}</AppText>
          ) : null}
          {closing.closedBy ? <AppText variant="xs" tone="muted">{`Closed by ${closing.closedBy.name}`}</AppText> : null}
        </Card>
      ) : !meeting.isToday ? (
        <NextStepCard state="waiting" title={meeting.nextMeeting ? `This center meets on ${fromApiDate(meeting.nextMeeting.date)} at ${meeting.nextMeeting.time}` : 'No meeting today'} description="Attendance is marked on the meeting day." />
      ) : meeting.canClose ? (
        <NextStepCard title="Everyone is marked · close the meeting" description="Count the cash, then close. Payments after closing count as late." />
      ) : meeting.canMark ? (
        <NextStepCard
          title={unmarked.length ? `Mark who came: ${unmarked.length} left` : 'Attendance is marked'}
          description="Tap a member to collect on the loan."
          progress={{ done: meeting.members - unmarked.length, total: meeting.members, label: `${meeting.present} present · ${meeting.absent} absent` }}
        />
      ) : null}
      {read.error && !read.loading ? <Callout tone="warning" icon="alert" title="Could not refresh" description={read.error.message} action={{ label: 'Retry', onPress: load }} /> : null}

      <Card padded={false}>
        <View style={s.summary}>
          <AppText variant="caps" tone="muted">Center collection</AppText>
          <View style={s.baseline}>
            <AppText variant="title" num>{formatMoney(meeting.collected)}</AppText>
            <AppText variant="sm" tone="muted" num>{`of ${formatMoney(meeting.due)} due`}</AppText>
          </View>
          <AppText variant="sm" bold num>{`${meeting.paid} of ${meeting.loans} paid`}</AppText>
          <MeterBar percent={meeting.due ? Math.min(100, Math.round((meeting.collected / meeting.due) * 100)) : 0} />
        </View>
        <StatRow
          items={[
            { label: 'Attendance', value: `${meeting.present} / ${meeting.members}` },
            { label: 'Partial', value: String(meeting.partial) },
            { label: 'Not paid', value: String(meeting.notPaid ?? 0) },
            { label: 'Overdue', value: formatMoney(meeting.overdue), danger: meeting.overdue > 0 },
          ]}
        />
      </Card>

      <View style={s.searchRow}>
        {meeting.startedAt ? <StatusChip label={`Started ${clock(meeting.startedAt)}`} tone="success" icon="mapPin" size="sm" keepCase /> : null}
        {meeting.canMark && unmarked.length > 1 ? (
          <AppButton size="sm" variant="ghost" title="Rest present" disabled={marking} onPress={() => mark(unmarked.map(customerId => ({ customerId, present: true })))} />
        ) : null}
      </View>

      <Card padded={false} style={s.clip}>
        {meeting.groups.map((g, gi) => (
          <View key={g.id} style={gi > 0 && s.groupDivider}>
            <View style={s.groupHead}>
              <AppText variant="caps" tone="muted">{g.name}</AppText>
              <AppText variant="xs" tone="muted" num>{`${formatMoney(g.paid)} of ${formatMoney(g.due)}`}</AppText>
            </View>
            {g.members.map(m => {
              const autopay = autopayChip(m.autopay);
              return (
                <View key={m.loanId}>
                  <ListRow
                    divider
                    leading={<Avatar name={m.name} size={36} />}
                    title={m.name}
                    subtitle={[
                      m.loanNo,
                      m.mode === 'CASH' ? 'Cash' : m.mode,
                      m.paidToday > 0 ? `${formatMoney(m.paidToday)} today` : null,
                      // Nothing due today: the next instalment instead.
                      m.status === 'NOTHING_DUE' && m.nextDueDate ? `Next ${m.nextAmount ? formatMoney(m.nextAmount) : ''} on ${fromApiDate(m.nextDueDate)}`.replace('  ', ' ') : null,
                    ].filter(Boolean).join(' · ')}
                    onPress={() => navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: m.loanId })}
                    right={
                      <View style={s.amountCol}>
                        <AppText variant="sm" bold num>{formatMoney(m.due)}</AppText>
                        {/* Received, the branch has not approved it: "Received" in place of "Paid". */}
                        <StatusChip size="sm" {...(m.status === 'PAID' && m.pendingAmount ? { label: 'Received', tone: 'warning', icon: 'clock' } : MEMBER_CHIP[m.status])} />
                        {autopay ? <StatusChip size="sm" keepCase {...autopay} /> : null}
                      </View>
                    }
                  />
                  {toggle(m)}
                </View>
              );
            })}
          </View>
        ))}
      </Card>
    </ScreenLayout>
  );
};

export default ApiCenterMeeting;
