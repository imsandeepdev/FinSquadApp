import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import {
  ActionBar, ActionBarAction, AppButton, AppText, Avatar, Callout, Card, ChipGroup, ListRow, MeterBar, NextStepCard, ScreenLayout, StatusChip,
} from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { formatMoney } from '../../../../utils/format';
import { useTheme } from '../../../../utils/provider/themeProvider';
import { useToast } from '../../../../utils/provider/toastProvider';
import { fromApiDate, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { canCollectFrom, dayText, groupAmounts, meetingAmounts, memberAmounts, nextMeeting, nextToCollect } from '../../../../reduxSaga/Helper/collect/collectHelper';
import { collectRequests } from '../../../../reduxSaga/Slice/collect/collectSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { MeetingMember } from '../../../../reduxSaga/TypeRequest/collect';
import FileGate from '../../Onboarding/FileGate';
import { TABS, goToTab } from '../../const';
import { useCollectApi } from '../../useStageApi';
import { autopayChip } from '../chips';
import StatRow from '../StatRow';
import { MEMBER_CHIP, clock } from './const';
import { getStyles } from './styles';

const ALL = 'all';

/**
 * One center's meeting (70): every member of its active groups, with or without a loan, by group. The center's officer marks present /
 * absent today (71); a tap on a member opens the loan (60), where the money is taken (61), or the customer's file when there is no loan.
 * Collect, Deposit and Close follow the server (`canCollect`, the receipts of 87, `canClose`): the app decides nothing by date or amount.
 */
const ApiCenterMeeting: React.FC<{ centerId: number; groupId?: number }> = ({ centerId, groupId }) => {
  const navigation = useNavigation<any>();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const { dispatch, collect, call } = useCollectApi();
  const read = call('fetchMeeting');
  const marking = call('markAttendance').loading;
  const meeting = collect.meeting?.centerId === centerId ? collect.meeting : null;
  const [picked, setPicked] = useState(groupId ? String(groupId) : ALL);

  // Again on every return: a payment taken on the loan changes the figures, and whose cash is still in hand (87).
  const load = useCallback(() => {
    dispatch(collectRequests.fetchMeeting(centerId));
    dispatch(collectRequests.fetchReceipts({ view: 'waiting' }));
    dispatch(collectRequests.fetchMeetings()); // 69: the meeting that comes next, shown once this one is closed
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

  const today = meeting.isToday;
  const closing = meeting.closing ?? null;
  const groups = meeting.groups.some(g => String(g.id) === picked) ? meeting.groups.filter(g => String(g.id) === picked) : meeting.groups;
  const shown = groups.flatMap(g => g.members);
  const everyone = meeting.groups.flatMap(g => g.members);
  // Attendance is per person; a customer with two loans has two rows.
  const unmarked = [...new Set(shown.filter(m => m.present === null).map(m => m.customerId))];
  const short = closing ? closing.cashReceipts - closing.cashCounted : 0;
  const total = today ? meetingAmounts(meeting, true) : groupAmounts(everyone, false);
  // Cash of this center that the officer still holds: a waiting receipt of one of its members whose turn is DEPOSIT.
  const ids = new Set(everyone.map(m => m.customerId));
  const cashHere = collect.receipts?.view === 'waiting' && collect.receipts.items.some(r => r.turn === 'DEPOSIT' && ids.has(r.customerId));
  const whyNot = closing ? 'The meeting is closed: the attendance cannot change.' : meeting.nextMeeting && !today ? `This center meets on ${dayText(meeting.nextMeeting.date)}.` : 'Only the officer of this center marks who came.';

  // One main button that changes with the state: mark, then close, then deposit.
  const main: ActionBarAction | null = meeting.canMark && unmarked.length
    ? { label: `Mark ${unmarked.length} present`, icon: 'check', loading: marking, onPress: () => mark(unmarked.map(customerId => ({ customerId, present: true }))) }
    : meeting.canClose
    ? { label: 'Close meeting', icon: 'lock', onPress: () => navigation.navigate(MFI_ROUTES.CLOSE_MEETING, { centerId }) }
    : cashHere
    ? { label: 'Deposit', icon: 'wallet', onPress: () => navigation.navigate(MFI_ROUTES.CASH) }
    : null;
  const overdueList: ActionBarAction = { label: 'Overdue list', icon: 'alert', variant: 'secondary', onPress: () => goToTab(navigation, TABS.COLLECT, { view: 'overdue' }) };

  const next = closing ? nextMeeting(collect.meetings, centerId) : null;

  const open = (m: MeetingMember) =>
    m.loanId !== null ? navigation.navigate(MFI_ROUTES.LOAN_ACCOUNT, { loanId: m.loanId, centerId, queue: nextToCollect(everyone, m, today) }) : navigation.navigate(MFI_ROUTES.CUSTOMER_ONBOARDING, { customerId: m.customerId });

  const toggle = (m: MeetingMember) => (
    <View style={[s.marks, !meeting.canMark && s.faded]}>
      {([['Present', true], ['Absent', false]] as const).map(([title, present]) => (
        <AppButton
          key={title}
          size="sm"
          variant={m.present === present ? (present ? 'primary' : 'dangerSolid') : 'secondary'}
          title={title}
          disabled={meeting.canMark && marking}
          onPress={() => (meeting.canMark ? mark([{ customerId: m.customerId, present }]) : toast.show(whyNot, { tone: 'warning' }))}
        />
      ))}
    </View>
  );

  /** The one line under a member: why no Collect button, or what already came. */
  const lineOf = (m: MeetingMember, collectable: boolean) => {
    if (m.loanId === null) return null;
    if ((m.pendingAmount ?? 0) > 0 && !collectable) return 'Branch checks it';
    if (!collectable && m.collectFrom) return `Collect from ${dayText(m.collectFrom)}`;
    if (today && (m.advance ?? 0) > 0 && m.paidToday === 0) return 'Paid before';
    // Nothing is due today: the next instalment, so the member can be told.
    if (m.status === 'NOTHING_DUE' && m.nextDueDate && m.nextAmount) return `Next ${formatMoney(m.nextAmount)} on ${fromApiDate(m.nextDueDate)}`;
    return null;
  };

  return (
    <ScreenLayout
      title={`Meeting · ${meeting.name}`}
      subtitle={[meeting.code, meeting.nextMeeting ? `${fromApiDate(meeting.nextMeeting.date)} · ${meeting.nextMeeting.time}` : null].filter(Boolean).join(' · ')}
      onRefresh={load}
      refreshing={read.loading}
      footer={<ActionBar layout={main ? 'row' : undefined} actions={main ? [overdueList, main] : [overdueList]} />}>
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
          {next ? (
            <ListRow
              icon="users"
              title={`Next meeting: ${next.name}`}
              subtitle={`${next.time.slice(0, 5)} · ${formatMoney(meetingAmounts(next, true).left)} to collect`}
              onPress={() => navigation.replace(MFI_ROUTES.CENTER_MEETING, { centerId: next.centerId })}
            />
          ) : null}
        </Card>
      ) : !today ? (
        <NextStepCard state="waiting" title={meeting.nextMeeting ? `This center meets on ${fromApiDate(meeting.nextMeeting.date)} at ${meeting.nextMeeting.time}` : 'No meeting today'} description="Attendance is marked on the meeting day." />
      ) : meeting.canClose ? (
        <NextStepCard title="Everyone is marked · close the meeting" description="Count the cash, then close. Payments after closing count as late." />
      ) : meeting.canMark ? (
        <NextStepCard
          title={unmarked.length ? `Mark who came: ${unmarked.length} left` : 'Attendance is marked'}
          description="Members without a loan are marked too. Tap a member to collect on the loan."
          progress={{ done: meeting.members - meeting.present - meeting.absent, total: meeting.members, label: `${meeting.present} present · ${meeting.absent} absent` }}
        />
      ) : null}
      {read.error && !read.loading ? <Callout tone="warning" icon="alert" title="Could not refresh" description={read.error.message} action={{ label: 'Retry', onPress: load }} /> : null}

      <Card padded={false}>
        <View style={s.summary}>
          <AppText variant="caps" tone="muted">{today ? 'Left to collect today' : total.date ? `Left to collect for ${dayText(total.date)}` : 'Center collection'}</AppText>
          {total.none ? (
            <AppText variant="sm" tone="muted">No loan yet, nothing to collect</AppText>
          ) : (
            <>
              <View style={s.baseline}>
                <AppText variant="title" num>{formatMoney(total.left)}</AppText>
                <AppText variant="sm" tone="muted" num>{`${formatMoney(total.received)} of ${formatMoney(total.toCollect)} is in`}</AppText>
              </View>
              {today ? <AppText variant="sm" bold num>{`${meeting.paid} of ${meeting.loans} have paid`}</AppText> : null}
              {today && (meeting.advance ?? 0) > 0 ? <AppText variant="xs" tone="muted" num>{`${formatMoney(meeting.advance ?? 0)} came before today`}</AppText> : null}
              <MeterBar percent={total.toCollect ? Math.min(100, Math.round((total.received / total.toCollect) * 100)) : 0} />
            </>
          )}
        </View>
        <StatRow
          items={[
            { label: 'Came', value: `${meeting.present} / ${meeting.members}` },
            { label: 'Part paid', value: String(meeting.partial) },
            { label: 'Not paid', value: String(meeting.notPaid ?? 0) },
            { label: 'Overdue', value: formatMoney(meeting.overdue), danger: meeting.overdue > 0 },
          ]}
        />
      </Card>

      {meeting.startedAt ? (
        <View style={s.searchRow}>
          <StatusChip label={`Started ${clock(meeting.startedAt)}`} tone="success" icon="mapPin" size="sm" keepCase />
        </View>
      ) : null}

      {meeting.groups.length > 1 ? (
        <View style={s.filter}>
          <ChipGroup
            scroll
            value={groups.length === 1 ? String(groups[0].id) : ALL}
            onChange={setPicked}
            options={[
              { label: `All ${meeting.groups.length} groups`, value: ALL },
              ...meeting.groups.map(g => {
                const a = groupAmounts(g.members, today);
                return { label: a.left > 0 ? `${g.name} · ${formatMoney(a.left)}` : g.name, value: String(g.id) };
              }),
            ]}
          />
        </View>
      ) : null}

      <Card padded={false} style={s.clip}>
        {groups.map((g, gi) => {
          const a = groupAmounts(g.members, today);
          return (
            <View key={g.id} style={gi > 0 && s.groupDivider}>
              <View style={s.groupHead}>
                <AppText variant="caps" tone="muted">{g.name}</AppText>
                <AppText variant="xs" tone="muted" num>
                  {a.none ? 'No loan yet' : [`${formatMoney(a.received)} paid`, `${formatMoney(a.left)} left`, a.late > 0 ? `${formatMoney(a.late)} late` : null].filter(Boolean).join(' · ')}
                </AppText>
              </View>
              {g.members.map(m => {
                const autopay = autopayChip(m.autopay);
                const noLoan = m.loanId === null;
                const mine = memberAmounts(m, today);
                const collectable = canCollectFrom(m, today);
                const line = lineOf(m, collectable);
                return (
                  // A member without a loan has no loan id: the customer is the key.
                  <View key={`${m.customerId}-${m.loanId ?? 'none'}`}>
                    <ListRow
                      divider
                      leading={<Avatar name={m.name} size={36} />}
                      title={m.name}
                      subtitle={[
                        m.role && m.role !== 'Member' ? m.role : null,
                        noLoan ? (m.role === 'Member' || !m.role ? 'Member' : null) : m.loanNo,
                        noLoan ? null : m.mode === 'CASH' ? 'Cash' : m.mode,
                        m.paidToday > 0 ? `${formatMoney(m.paidToday)} today` : null,
                        // Nothing due today: the next instalment instead.
                        m.status === 'NOTHING_DUE' && m.nextDueDate ? `Next ${m.nextAmount ? formatMoney(m.nextAmount) : ''} on ${fromApiDate(m.nextDueDate)}`.replace('  ', ' ') : null,
                      ].filter(Boolean).join(' · ')}
                      onPress={() => open(m)}
                      right={
                        <View style={s.amountCol}>
                          {noLoan ? null : <AppText variant="sm" bold num>{formatMoney(today ? m.due : mine.left)}</AppText>}
                          {/* All of it in: PAID at once, also while the branch still checks it (the line below says so). */}
                          {collectable ? (
                            <AppButton size="sm" title={m.paidToday > 0 ? 'Rest' : 'Collect'} onPress={() => open(m)} />
                          ) : (
                            <StatusChip size="sm" {...MEMBER_CHIP[m.status]} />
                          )}
                          {autopay ? <StatusChip size="sm" keepCase {...autopay} /> : null}
                        </View>
                      }
                    />
                    {line ? <AppText variant="xs" tone="muted" style={s.note}>{line}</AppText> : null}
                    {toggle(m)}
                  </View>
                );
              })}
            </View>
          );
        })}
      </Card>
    </ScreenLayout>
  );
};

export default ApiCenterMeeting;
