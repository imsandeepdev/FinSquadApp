import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppButton, AppText, Card, ListRow } from '../../../../../common/components';
import { responsiveSize as rs } from '../../../../../common/res';
import { formatMoney } from '../../../../../common/utils/format';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { MeetingTicket as Ticket, dayText } from '../../../../../reduxSaga/Helper/collect/collectHelper';
import { HomeData, HomeFollow } from '../../../../../reduxSaga/TypeRequest/home/homeTypes';
import CallButton from '../../../CallButton';
import MeetingTicket from '../../../Repayment/MeetingTicket';
import StatRow from '../../../Repayment/StatRow';
import SectionHead from '../SectionHead';
import { FOLLOW_WHY, waitingAtBranch } from '../view';

/** The new parts of Home (74, 27 Dec 2026). Each is drawn only when the server sent it: a null part is left out, never shown as ₹0. */

/** The meetings as tickets in one row, moved with a finger: today's, then the later ones. A tap opens the center sheet. */
export const TicketRail: React.FC<{ tickets: Ticket[]; onOpen: (t: Ticket) => void }> = ({ tickets, onOpen }) =>
  tickets.length ? (
    <View style={styles.section}>
      <SectionHead title={tickets.some(t => t.today) ? 'Meetings' : 'Next meetings'} right={`${tickets.length}`} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail} style={styles.bleed}>
        {tickets.map(t => <MeetingTicket key={t.centerId} ticket={t} onPress={() => onOpen(t)} />)}
      </ScrollView>
    </View>
  ) : null;

/** Cash with me: in hand, today's cash book, whose cash it is, what is with the branch, and Deposit. */
export const CashWithMe: React.FC<{ cash: NonNullable<HomeData['cash']>; onDeposit: () => void; onWaiting: () => void }> = ({ cash, onDeposit, onWaiting }) => {
  const atBranch = waitingAtBranch(cash.waiting);
  const moved = cash.collectedToday > 0 || cash.depositedToday > 0;
  return (
    <View style={styles.section}>
      <SectionHead title="Cash with me" right={`limit ${formatMoney(cash.limit)}`} />
      <Card padded={false}>
        <View style={styles.pad}>
          <AppText variant="display" num tone={cash.overLimit ? 'danger' : 'default'}>{formatMoney(Math.max(0, cash.inHand))}</AppText>
          {cash.fromEarlier > 0 ? <AppText variant="sm" bold tone="warning" num>{`${formatMoney(cash.fromEarlier)} is from earlier days`}</AppText> : null}
          {cash.overLimit ? <AppText variant="xs" bold tone="danger">Above the limit: deposit it soon</AppText> : null}
        </View>
        {/* The day's book only when something was taken or deposited today: opening + taken - deposited = in hand. */}
        {moved ? (
          <StatRow items={[{ label: 'Morning', value: formatMoney(cash.opening) }, { label: 'Taken today', value: formatMoney(cash.collectedToday) }, { label: 'Deposited', value: formatMoney(cash.depositedToday) }]} />
        ) : null}
        {cash.groups.map(g => (
          <ListRow key={`${g.center}-${g.group}`} divider icon="users" title={g.group} subtitle={`${g.center} · ${g.customers} ${g.customers === 1 ? 'customer' : 'customers'}`} right={<AppText variant="sm" bold num>{formatMoney(g.amount)}</AppText>} />
        ))}
        {atBranch.count ? (
          <ListRow divider icon="hourglass" tone="warning" title={`${formatMoney(atBranch.amount)} with the branch`} subtitle={`${atBranch.count} ${atBranch.count === 1 ? 'receipt waits' : 'receipts wait'} to be counted, checked or approved`} chevron onPress={onWaiting} />
        ) : null}
        {cash.inHand > 0 ? (
          <View style={styles.pad}>
            <AppButton size="sm" icon="banknote" title="Deposit" onPress={onDeposit} />
          </View>
        ) : null}
      </Card>
    </View>
  );
};

/** Overdue by group, the largest first, each with a bar against the largest. Nobody behind says so. */
export const OverdueGroups: React.FC<{ overdue: NonNullable<HomeData['overdue']>; onOpen: (group?: string) => void }> = ({ overdue, onOpen }) => {
  const { theme: { themeColor: c } } = useTheme();
  const groups = overdue.groups ?? [];
  const most = Math.max(1, ...groups.map(g => g.amount));
  return (
    <View style={styles.section}>
      <SectionHead title="Overdue" right={overdue.customers ? `${formatMoney(overdue.amount)} · ${overdue.customers}` : undefined} onRight={overdue.customers ? () => onOpen() : undefined} />
      <Card padded={false}>
        {overdue.customers ? null : <AppText variant="sm" tone="muted" style={styles.pad}>Nobody is behind.</AppText>}
        {groups.map((g, i) => (
          <View key={`${g.center}-${g.group}`}>
            <ListRow
              divider={i > 0}
              icon="alert"
              tone="danger"
              title={g.group}
              subtitle={`${g.center} · ${g.customers} ${g.customers === 1 ? 'customer' : 'customers'} · ${g.daysLate} days late`}
              right={<AppText variant="sm" bold num tone="danger">{formatMoney(g.amount)}</AppText>}
              onPress={() => onOpen(g.group)}
            />
            <View style={[styles.track, { backgroundColor: c.surface3 }]}>
              <View style={[styles.fill, { backgroundColor: c.tone.danger.solid, width: `${Math.max(4, (g.amount / most) * 100)}%` }]} />
            </View>
          </View>
        ))}
      </Card>
    </View>
  );
};

/** To call or visit today, the most pressing first. Call only in the server's hours; the row opens the loan card. */
export const FollowToday: React.FC<{ follow: NonNullable<HomeData['follow']>; contact: HomeData['contact']; onOpen: (f: HomeFollow) => void; onCalled: (f: HomeFollow) => void; onSeeAll: () => void }> = ({ follow, contact, onOpen, onCalled, onSeeAll }) =>
  follow.items.length ? (
    <View style={styles.section}>
      <SectionHead title="To call or visit today" right={`${follow.total}`} onRight={onSeeAll} />
      <Card padded={false}>
        {follow.items.map((f, i) => (
          <ListRow
            key={f.loanId}
            divider={i > 0}
            icon="phone"
            tone={f.why === 'PROMISE_BROKEN' || f.why === 'AUTOPAY_FAILED' ? 'danger' : 'warning'}
            title={f.name}
            subtitle={[FOLLOW_WHY[f.why] ?? f.why, formatMoney(f.amount), f.promise ? `promised ${formatMoney(f.promise.amount)} for ${dayText(f.promise.date, true)}` : null, f.group].filter(Boolean).join(' · ')}
            right={f.phone ? <CallButton phone={f.phone} hours={contact} onCalled={() => onCalled(f)} /> : undefined}
            onPress={() => onOpen(f)}
          />
        ))}
      </Card>
    </View>
  ) : null;

/** Loans and disbursement: paid out today, this month, waiting; running loans, outstanding, late. */
export const LoansCard: React.FC<{ d: HomeData; onPress: () => void; onRunning: () => void }> = ({ d, onPress, onRunning }) => (
  <View style={styles.section}>
    <SectionHead title="Loans and disbursement" right="Disburse status" onRight={onPress} />
    <Card padded={false}>
      <StatRow
        topBorder={false}
        items={[
          ...(d.paidOutToday ? [{ label: 'Paid out today', value: `${d.paidOutToday.loans} · ${formatMoney(d.paidOutToday.amount)}` }] : []),
          ...(d.portfolio ? [{ label: 'This month', value: `${d.portfolio.disbursedThisMonth.loans} · ${formatMoney(d.portfolio.disbursedThisMonth.amount)}` }] : []),
          { label: 'Waiting', value: String(d.counts.payoutsPending) },
        ]}
      />
      {d.portfolio ? (
        <StatRow
          items={[
            { label: 'Running loans', value: String(d.portfolio.activeLoans) },
            { label: 'Outstanding', value: formatMoney(d.portfolio.outstanding) },
            ...(d.overdue ? [{ label: 'Late', value: String(d.overdue.customers), danger: d.overdue.customers > 0 }] : []),
          ]}
        />
      ) : null}
      <ListRow divider icon="list" title="Running loans" subtitle="Everyone who repays now" chevron onPress={onRunning} />
    </Card>
  </View>
);

const styles = StyleSheet.create({
  section: { gap: rs(12) },
  // The row of tickets runs to the edges of the screen.
  bleed: { marginHorizontal: -rs(16) },
  rail: { gap: rs(10), paddingHorizontal: rs(16) },
  pad: { padding: rs(14), gap: rs(4) },
  track: { height: rs(4), marginHorizontal: rs(14), marginBottom: rs(10), borderRadius: rs(2), overflow: 'hidden' },
  fill: { height: rs(4), borderRadius: rs(2) },
});
