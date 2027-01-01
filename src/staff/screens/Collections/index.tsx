import React, { useState } from 'react';
import { View } from 'react-native';
import { AppText, Card, SegmentedControl } from '../../../common/components';
import { formatMoney } from '../../../common/utils/format';
import { taskInfo } from '../../../reduxSaga/Helper/branch/branchHelper';
import { CollectionMember, MembersQuery } from '../../../reduxSaga/TypeRequest/branch';
import { useMenu, useRead } from '../../api';
import { many } from '../../data/time';
import { Bar, BarKey, Empty, End, List, Load, Page, PersonRow, Row, Slip, Three, Title, layout, whole } from '../../kit';
import { useStaffNav } from '../../nav';
import { BY, By, MoneyRows } from '../Home';

/** 121. Today's money of the branch: the whole day, then by center, group and agent, in the server's order. */
export const Collections: React.FC = () => {
  const nav = useStaffNav();
  const { may } = useMenu();
  const [by, setBy] = useState<By>('center');
  const read = useRead('fetchCollections');
  const waits = (useRead('fetchApprovals').data?.items ?? []).filter(t => taskInfo(t).label === 'Collections');
  return (
    <Page title="Collections" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {money => {
          const m = money.summary;
          const closed = money.centers.filter(c => c.meeting === 'CLOSED').length;
          const meetings = money.centers.filter(c => c.meeting !== 'NONE').length;
          return (
            <>
              <Slip c={{ collected: m.received, left: m.left + m.missed, cash: m.cash, upi: m.upi, autopay: m.autopay }} overdue={m.overdue} />
              <List>
                {waits.length > 0 ? <Row icon="stamp" tone="warning" title={may('collectionApprovals:edit') ? 'Collections to approve' : 'Collections to check'} subtitle={waits.map(t => t.title).join(', ')} onPress={() => nav.open('approvals', { kind: 'Collections' })} /> : null}
                {m.missedCount > 0 ? <Row icon="alert" tone="danger" title={`${many(m.missedCount, 'customer')} missed today`} subtitle={`${whole(m.missed)} not received`} onPress={() => nav.push('members', { missed: true, name: 'Missed today' })} /> : null}
                <Row icon="wallet" tone="info" title="Cash and deposits" subtitle="With the agents, to verify, verified" onPress={() => nav.open('branchCash')} />
                <Row icon="alert" tone="danger" title="Overdue" subtitle={`${many(m.overdueCount, 'customer')}, ${whole(m.overdue)}`} onPress={() => nav.open('overdue')} />
                {may('collections:edit') ? <Row icon="repeat" tone="info" title="Autopay today" subtitle="Send debits, see results" onPress={() => nav.open('autopayToday')} /> : null}
              </List>
              <Title right={meetings ? `${closed} of ${meetings} meetings closed` : 'No meeting today'}>Today’s collection</Title>
              <SegmentedControl small options={BY} value={by} onChange={v => setBy(v as By)} />
              {money[`${by}s` as const].length ? <Card><MoneyRows money={money} by={by} /><BarKey /></Card> : <Empty good>Nothing is due today.</Empty>}
            </>
          );
        }}
      </Load>
    </Page>
  );
};

/** `state` of 122. */
const STATE: Record<string, { tone: 'success' | 'warning' | 'danger' | 'neutral'; label: string }> = {
  PAID: { tone: 'success', label: 'Paid' }, PART: { tone: 'warning', label: 'Part' }, ABSENT: { tone: 'danger', label: 'Absent' }, NOT_PAID: { tone: 'danger', label: 'Not paid' }, DUE: { tone: 'neutral', label: 'Due' }, BANK: { tone: 'neutral', label: 'With the bank' },
};
const MODE: Record<string, string> = { CASH: 'Cash', UPI: 'UPI', AUTOPAY: 'Autopay' };
const MemberRow: React.FC<{ m: CollectionMember; place?: boolean }> = ({ m, place }) => {
  const nav = useStaffNav();
  // Today's installment came on an earlier day: PAID with nothing due.
  const earlier = m.state === 'PAID' && !m.due && !!m.advance;
  return (
    <PersonRow
      name={m.name}
      lines={[place ? [m.group, m.center].filter(Boolean).join(', ') : null, !m.overdue && (m.paid && m.mode ? MODE[m.mode] ?? m.mode : null)]}
      badLine={m.overdue > 0 && `${formatMoney(m.overdue)} overdue, ${m.daysLate} days late`}
      right={<End amount={formatMoney(earlier ? m.advance! : m.paid || m.due)} chip={earlier ? { tone: 'success', label: 'Paid earlier' } : STATE[m.state] ?? { tone: 'neutral', label: m.state }} />}
      onPress={() => nav.loanCard(m.loanId)}
      chevron={false}
    />
  );
};

/** 122. A center, a group, or who missed today: its money, then who paid and who did not. */
export const Members: React.FC<{ route: { params: MembersQuery & { name?: string } } }> = ({ route }) => {
  const nav = useStaffNav();
  const { name, ...query } = route.params;
  const read = useRead('fetchMembers', query);
  const agent = read.data?.center?.agent ?? read.data?.groups[0]?.agent ?? null;
  return (
    <Page title={name ?? read.data?.center?.name ?? 'Collection'} sub={query.missed ? 'Who should have paid by now' : read.data?.center?.time ? `Meeting at ${read.data.center.time}` : undefined} onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {data => (
          <>
            <Card style={layout.field}>
              <Three m={data} />
              <Bar m={data} />
              <View style={layout.between}><AppText variant="caption" tone="muted">{data.loans ? `${data.paid} of ${data.loans} paid` : 'Nothing due today'}</AppText><AppText variant="caption" tone={data.absent ? 'danger' : 'muted'}>{data.absent ? `${data.absent} absent` : 'None absent'}</AppText></View>
            </Card>
            {agent && !query.missed ? <List><PersonRow name={agent.name} lines={['Agent']} onPress={() => nav.push('person', { id: agent.id })} /></List> : null}
            {data.groups.map(g => (
              <View key={g.id} style={layout.field}>
                <Title right={`${whole(g.received)} of ${whole(g.due)}`}>{g.name}</Title>
                <List>{g.members.map(m => <MemberRow key={m.loanId} m={m} place={!!query.missed} />)}</List>
              </View>
            ))}
            {!data.groups.length ? <Empty good>{query.missed ? 'Nobody missed an installment today.' : 'Nobody is due here today.'}</Empty> : null}
          </>
        )}
      </Load>
    </Page>
  );
};
