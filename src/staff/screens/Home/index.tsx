import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText, Avatar, Card, IconName, ScreenLayout, SegmentedControl, Skeleton, StatusChip } from '../../../common/components';
import { responsiveSize as rs } from '../../../common/res';
import { formatINR } from '../../../common/utils/format';
import { useTheme } from '../../../common/utils/provider/themeProvider';
import { attentionInfo, noteText, stageInfo, stepLabel, taskInfo, taskParams } from '../../../reduxSaga/Helper/branch/branchHelper';
import {
  Activity, AttentionItem, BranchBusiness, BranchCash, BranchCollections, BranchHome, Closing as ClosingData, Lead, MoneySummary, MonthFigures, Task, TeamPerson,
} from '../../../reduxSaga/TypeRequest/branch';
import { useMenu, useRead } from '../../api';
import { agoWord, many, sum } from '../../data/time';
import { Bar, BarKey, Cells, Empty, Kinds, Link, List, Load, Meter, MoneyRow, PersonRow, Row, Slip, Three, Title, Verb, Way, layout, useCall, whole } from '../../kit';
import { useStaffNav } from '../../nav';
import { useStaffUser } from '../../session';
import { getStyles } from './styles';

// Home (API 100). The server sends each part only to who may see it: a part that is null is left out, never shown as 0.
// The order is the same for everyone: what I decide, what is wrong, today's money, what is left to close the day, the month.

const MEETING: Record<string, string> = { CLOSED: 'Closed', STARTED: 'Running', SCHEDULED: 'Later', NONE: 'No meeting' };
const paidText = (x: { paid: number; loans: number; absent: number }) => [`${x.paid} of ${x.loans} paid`, x.absent > 0 && `${x.absent} absent`].filter(Boolean).join(', ');

// ----------------------------------------------------------- today's money ----
export type By = 'center' | 'group' | 'agent';
export const BY = [{ value: 'center', label: 'Centers' }, { value: 'group', label: 'Groups' }, { value: 'agent', label: 'Agents' }];
/** The rows come in the server's order (most missed first): it is not changed here. */
export const MoneyRows: React.FC<{ money: BranchCollections; by: By; limit?: number }> = ({ money, by, limit }) => {
  const nav = useStaffNav();
  const rows = by === 'center'
    ? money.centers.map(x => ({ ...x, end: [MEETING[x.meeting] ?? x.meeting, x.time].filter(Boolean).join(', '), open: () => nav.push('members', { centerId: x.id, name: x.name }) }))
    : by === 'group'
      ? money.groups.map(x => ({ ...x, end: x.center?.name ?? '', open: () => nav.push('members', { groupId: x.id, name: x.name }) }))
      : money.agents.map(x => ({ ...x, end: x.meetings ? `${x.meetingsClosed} of ${many(x.meetings, 'meeting')} closed` : 'No meeting today', open: () => nav.push('person', { id: x.id }) }));
  return (
    <>
      {rows.slice(0, limit).map(x => (
        <MoneyRow
          key={x.id}
          name={x.name}
          right={x.missed + x.left > 0 ? `${whole(x.missed + x.left)} left` : x.loans ? 'Completed' : 'Nothing due'}
          rightTone={x.missed ? 'danger' : 'default'}
          bar={<Bar m={x} />}
          left={[x.loans ? paidText(x) : null, x.advance ? `${whole(x.advance)} paid earlier` : null].filter(Boolean).join(', ')}
          end={x.end}
          onPress={x.open}
        />
      ))}
    </>
  );
};
const Money: React.FC<{ money: BranchCollections }> = ({ money }) => {
  const nav = useStaffNav();
  const [by, setBy] = useState<By>('center');
  return (
    <>
      <Title link={{ label: 'See all', onPress: () => nav.open('collections') }}>Today’s collection</Title>
      <SegmentedControl small options={BY} value={by} onChange={v => setBy(v as By)} />
      <Card><Three m={money.summary} /><MoneyRows money={money} by={by} limit={3} /><BarKey /></Card>
    </>
  );
};

// ------------------------------------------------------------------- cash ----
export const CashWay: React.FC<{ cash: BranchCash }> = ({ cash }) => (
  <Way of={[
    { label: 'With agents', value: whole(cash.withAgents), icon: 'smartphone', tone: cash.agents.some(a => a.fromEarlierDays > 0) ? 'danger' : 'warning' },
    { label: 'To verify', value: whole(cash.toVerify), icon: 'clock', tone: 'info' },
    { label: 'Verified today', value: whole(cash.verifiedToday), icon: 'checkCircle', tone: 'success' },
  ]} />
);
export const CashAgents: React.FC<{ cash: BranchCash }> = ({ cash }) => {
  const nav = useStaffNav();
  return (
    <>
      {cash.agents.map(a => (
        <MoneyRow
          key={a.id}
          name={a.name}
          right={whole(a.cashInHand)}
          bar={<Meter share={cash.limit ? a.cashInHand / cash.limit : 0} tone={a.fromEarlierDays > 0 ? 'danger' : 'warning'} />}
          left={a.fromEarlierDays > 0 ? `${whole(a.fromEarlierDays)} pending from earlier` : a.cashInHand > 0 ? 'Collected today' : 'No cash in hand'}
          leftTone={a.fromEarlierDays > 0 ? 'danger' : undefined}
          end={`limit ${formatINR(cash.limit)}`}
          onPress={() => nav.push('person', { id: a.id })}
        />
      ))}
    </>
  );
};

// ------------------------------------------------------- where files stop ----
const WHO: ['AGENT' | 'BRANCH', string][] = [['AGENT', 'Pending with agents'], ['BRANCH', 'Pending with branch']];
/** One bar a step: how many files stand there, what they wait for, how many for over a week. */
export const StepBar: React.FC<{ label: string; count: number; share: number; tone: 'warning' | 'danger'; notes?: string[]; old?: string; onPress?: () => void }> = ({ label, count, share, tone, notes = [], old, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <Pressable disabled={!onPress || !count} onPress={onPress} style={s.step}>
      <View style={s.stepLine}>
        <AppText variant="sm" style={s.stepLabel} numberOfLines={1}>{label}</AppText>
        <View style={layout.flex}><Meter share={share} tone={tone} /></View>
        <AppText variant="sm" bold num style={s.stepCount}>{count}</AppText>
      </View>
      {notes.length || old ? <AppText variant="caption" tone="muted" style={s.stepMore}>{notes.join(' · ')}{notes.length && old ? ' · ' : ''}{old ? <AppText variant="caption" tone="danger">{old}</AppText> : null}</AppText> : null}
    </Pressable>
  );
};
/** Where the files stand, small: one tile a step, the share of agents and branch on one bar. What a step waits for is on the Files screen. */
const Files: React.FC<{ files: NonNullable<BranchHome['files']> }> = ({ files }) => {
  const nav = useStaffNav();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const tone = { AGENT: themeColor.tone.warning, BRANCH: themeColor.tone.danger };
  const of = (owner: 'AGENT' | 'BRANCH') => files.steps.filter(x => x.owner === owner);
  const count = (owner: 'AGENT' | 'BRANCH') => sum(of(owner), x => x.count);
  return (
    <>
      <Title link={{ label: 'See all', onPress: () => nav.open('files') }}>KYC and loan files</Title>
      <Card style={layout.sheet}>
        <View style={layout.between}>
          <View style={s.fileSum}><AppText variant="title" num>{files.total}</AppText><AppText variant="xs" tone="muted">in progress</AppText></View>
          <View style={s.fileKeys}>
            {WHO.map(([owner, label]) => (
              <View key={owner} style={s.fileKey}><View style={[layout.keyDot, { backgroundColor: tone[owner].solid }]} /><AppText variant="caption" tone="muted">{label.replace('Pending with ', 'With ')} {count(owner)}</AppText></View>
            ))}
          </View>
        </View>
        {files.total > 0 ? (
          <View style={[s.bands, { backgroundColor: themeColor.surface3 }]}>
            {WHO.map(([owner]) => (count(owner) ? <View key={owner} style={{ flexGrow: count(owner), backgroundColor: tone[owner].solid }} /> : null))}
          </View>
        ) : null}
        {WHO.map(([owner, label]) => (of(owner).length ? (
          <View key={owner} style={s.fileGroup}>
            <AppText variant="caps" tone="muted">{label}</AppText>
            <View style={s.fileGrid}>
              {of(owner).map(x => (
                <Pressable
                  key={x.step}
                  disabled={!x.count}
                  onPress={() => nav.open('files', { step: x.step })}
                  accessibilityRole="button"
                  accessibilityLabel={`${stepLabel(x.step)}, ${many(x.count, 'file')}${x.old ? `, ${x.old} over 7 days` : ''}`}
                  style={({ pressed }) => [s.fileTile, { backgroundColor: x.count ? tone[owner].bg : themeColor.surface2, opacity: pressed ? 0.7 : x.count ? 1 : 0.6 }]}>
                  <View style={layout.between}>
                    <AppText variant="h2" num style={x.count ? { color: tone[owner].fg } : undefined} tone={x.count ? undefined : 'muted'}>{x.count}</AppText>
                    {x.old > 0 ? <View style={[s.fileOld, { backgroundColor: themeColor.tone.danger.solid }]}><AppText variant="caption" bold num style={s.onInk}>{x.old} late</AppText></View> : null}
                  </View>
                  <AppText variant="caption" tone="muted" numberOfLines={1}>{stepLabel(x.step)}</AppText>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null))}
      </Card>
    </>
  );
};

/** Bones in the shape of Home: the collection card, a title, a list. */
const HomeBones: React.FC = () => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  return (
    <View style={{ gap: rs(12) }}>
      <View style={[s.boneHero, { backgroundColor: themeColor.surface3 }]}>
        <Skeleton width="40%" height={22} radius={11} />
        <Skeleton width="34%" height={30} />
        <Skeleton width="46%" height={12} />
        <View style={s.fileGrid}>{[0, 1, 2].map(i => <View key={i} style={layout.flex}><Skeleton height={54} radius={14} /></View>)}</View>
      </View>
      <Skeleton width="44%" height={18} />
      <Card><View style={s.boneRow}><Skeleton width={36} height={36} radius={12} /><View style={layout.flex}><Skeleton width="60%" height={12} /></View></View></Card>
      <Skeleton width="40%" height={18} />
      <Card style={layout.sheet}>
        {[0, 1, 2].map(i => <View key={i} style={s.boneRow}><Skeleton width={44} height={44} radius={12} /><View style={s.boneLines}><Skeleton width="70%" height={14} /><Skeleton width="45%" height={10} /></View><Skeleton width={64} height={34} radius={10} /></View>)}
      </Card>
    </View>
  );
};

// --------------------------------------------------------------- business ----
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const Trend: React.FC<{ trend: BranchBusiness['trend'] }> = ({ trend }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const most = Math.max(1, ...trend.map(t => t.amount));
  return (
    <View style={s.trend}>
      {trend.map((t, i) => {
        const last = i === trend.length - 1;
        return (
          <View key={t.month} style={s.trendCol}>
            {(last || t.amount === most) && t.amount > 0 ? <AppText variant="caption" bold num>{(t.amount / 100000).toFixed(1)} L</AppText> : null}
            <View style={[s.trendBar, { height: Math.max(2, (t.amount / most) * 74), backgroundColor: last ? themeColor.appColor : themeColor.surface3 }]} />
            <AppText variant="caption" tone="muted">{MONTHS[Number(t.month.slice(5, 7)) - 1] ?? t.month}</AppText>
          </View>
        );
      })}
    </View>
  );
};
/** "12% more" than last month up to the same day; nothing when last month had nothing. */
const Growth: React.FC<{ m: MonthFigures }> = ({ m }) => {
  if (!m.lastMonth.paidOut) return null;
  const more = Math.round(((m.month.paidOut - m.lastMonth.paidOut) / m.lastMonth.paidOut) * 100);
  return <StatusChip keepCase tone={more >= 0 ? 'success' : 'danger'} icon={more >= 0 ? 'up' : 'down'} label={`${Math.abs(more)}% ${more >= 0 ? 'more' : 'less'}`} />;
};
export const Business: React.FC<{ business: BranchBusiness }> = ({ business }) => {
  const [when, setWhen] = useState<'today' | 'month'>('month');
  const b = business[when];
  const before = (n: number) => (when === 'month' ? `${n} last month` : undefined);
  const last = business.lastMonth;
  return (
    <>
      <SegmentedControl small options={[{ value: 'today', label: 'Today' }, { value: 'month', label: 'This month' }]} value={when} onChange={v => setWhen(v as 'today' | 'month')} />
      <Card style={layout.sheet}>
        <View style={layout.between}>
          <View><AppText variant="caption" tone="muted">Paid out in {many(b.loans, 'loan')}</AppText><AppText variant="title" num>{formatINR(b.paidOut)}</AppText></View>
          {when === 'month' ? <Growth m={business} /> : null}
        </View>
        {when === 'month' ? <Trend trend={business.trend} /> : null}
        <Cells of={[['New customers', b.customers, before(last.customers)], ['Loans sent to credit', b.sentToCredit, before(last.sentToCredit)], ['Approved', b.approved, before(last.approved)], ['Rejected', b.rejected, before(last.rejected)]]} />
        <Cells of={[['Running loans', business.running.loans], ['Outstanding', `₹${(business.running.outstanding / 100000).toFixed(1)} L`], ...(b.daysToApprove != null ? [['Days to approve', b.daysToApprove, when === 'month' && last.daysToApprove != null ? `${last.daysToApprove} last month` : undefined] as [string, number, string?]] : [])]} />
      </Card>
    </>
  );
};

// ---------------------------------------------------------------- overdue ----
const bandName = (b: { from: number; to: number | null }) => (b.to == null ? `Over ${b.from - 1}` : b.from <= 1 ? `1 to ${b.to} days` : `${b.from} to ${b.to}`);
export const Late: React.FC<{ summary: MoneySummary }> = ({ summary }) => {
  const nav = useStaffNav();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const shades = [themeColor.tone.warning.solid, themeColor.tone.danger.border, themeColor.tone.danger.solid, themeColor.tone.danger.fg];
  return (
    <>
      <Title right={many(summary.overdueCount, 'customer')}>Overdue</Title>
      <Card onPress={() => nav.open('overdue')} style={layout.sheet}>
        <View style={layout.between}>
          <View><AppText variant="caption" tone="muted">Overdue amount</AppText><AppText variant="title" num tone="danger">{whole(summary.overdue)}</AppText></View>
          <AppIcon name="chevRight" size={18} color={themeColor.textSubtle} />
        </View>
        <View style={s.bands}>{summary.bands.map((b, i) => (b.amount > 0 ? <View key={b.from} style={{ flexGrow: b.amount, backgroundColor: shades[i % shades.length] }} /> : null))}</View>
        <View style={layout.three}>
          {summary.bands.map((b, i) => (
            <View key={b.from} style={layout.flex}>
              <View style={[layout.keyDot, { backgroundColor: shades[i % shades.length] }]} />
              <AppText variant="caption" tone="muted">{bandName(b)}</AppText>
              <AppText variant="sm" bold num>{b.customers}</AppText>
            </View>
          ))}
        </View>
        <View style={layout.between}><AppText variant="caption" tone="muted">{many(summary.promises.today, 'promise')} for today</AppText><AppText variant="caption" tone="danger">{summary.promises.broken} not kept</AppText></View>
      </Card>
    </>
  );
};

// ------------------------------------------------------------ the payouts ----
/** Only for who prepares payouts (disbursement:write): the numbers are those of the Payouts screen (111). */
const PayoutWay: React.FC = () => {
  const nav = useStaffNav();
  const { data } = useRead('fetchPayouts');
  if (!data) return null;
  const { prepare, approve, paidToday, failed } = data.summary;
  return (
    <>
      <Title link={{ label: 'See all', onPress: () => nav.open('branchPayouts') }}>Payouts</Title>
      <Card style={layout.sheet}>
        <Way of={[
          { label: 'To prepare', value: prepare.count, sub: whole(prepare.amount), icon: 'file', tone: 'warning' },
          { label: 'To approve', value: approve.count, sub: whole(approve.amount), icon: 'clock', tone: 'info' },
          { label: 'Paid today', value: paidToday.count, sub: whole(paidToday.amount), icon: 'checkCircle', tone: 'success' },
        ]} />
        {failed.count > 0 ? <Row icon="alert" tone="danger" title={`${many(failed.count, 'payout')} failed`} subtitle={whole(failed.amount)} onPress={() => nav.open('branchPayouts')} /> : null}
      </Card>
    </>
  );
};

// ------------------------------------------------------------------ leads ----
const LeadsToday: React.FC<{ leads: NonNullable<BranchHome['leads']> }> = ({ leads }) => {
  const nav = useStaffNav();
  const call = useCall();
  const stages = leads.stages ?? [];
  const most = Math.max(1, ...stages.map(x => x.count));
  return (
    <>
      <Title link={{ label: 'All leads', onPress: () => nav.open('leads') }}>Leads to call</Title>
      <Card>
        <Way of={[
          { label: 'To call today', value: leads.dueToday ?? 0, sub: leads.missed ? `${leads.missed} missed` : 'none missed' },
          { label: 'Open leads', value: leads.open ?? 0, sub: leads.openAmount != null ? whole(leads.openAmount) : undefined },
          { label: 'Customers made', value: leads.customers ?? 0 },
        ]} />
      </Card>
      <List>
        {(leads.items ?? []).slice(0, 4).map((l: Lead) => (
          <PersonRow
            key={l.id}
            name={l.name}
            lines={[`${formatINR(l.amount)}, ${l.purpose}, ${l.village}`]}
            onPress={() => nav.push('lead', { id: l.id })}
            // The call opens the lead too: what came of it is written down there.
            right={<Verb label="Call" icon="phone" onPress={() => { call(`+91${l.mobile}`); nav.push('lead', { id: l.id }); }} />}
          />
        ))}
      </List>
      {stages.length ? (
        <>
          <Title>Leads by stage</Title>
          <Card>{stages.map(x => <StepBar key={x.stage} label={stageInfo(x.stage).label} count={x.count} share={x.count / most} tone="warning" onPress={() => nav.push('leadList', { filter: x.stage })} />)}</Card>
        </>
      ) : null}
    </>
  );
};

/** The agents who report to this person: what they brought in, and what stands still. */
const TeamToday: React.FC<{ agents: TeamPerson[] }> = ({ agents }) => {
  const nav = useStaffNav();
  return (
    <>
      <Title link={{ label: 'See all', onPress: () => nav.open('team') }}>My agents this month</Title>
      <List>
        {agents.map(a => (
          <PersonRow
            key={a.id}
            name={a.name}
            lines={[a.month ? `${many(a.month.customers, 'new customer')}, ${many(a.month.loans, 'loan')}` : null]}
            badLine={!!a.oldFiles && `${many(a.oldFiles, 'file')} pending over 7 days`}
            right={a.month ? <AppText variant="sm" bold num>{whole(a.month.paidOut)}</AppText> : undefined}
            onPress={() => nav.push('person', { id: a.id })}
          />
        ))}
      </List>
    </>
  );
};

/** Lines of the bell, of "done today" and of the audit log. */
export const ActivityList: React.FC<{ items: Activity[]; fresh?: (a: Activity) => boolean }> = ({ items, fresh }) => {
  const nav = useStaffNav();
  return (
    <List>
      {items.map(a => (
        <Row
          key={a.id}
          icon={KIND_ICON[a.kind] ?? 'info'}
          tone={a.tone}
          title={`${fresh?.(a) ? '● ' : ''}${a.title}`}
          subtitle={[[a.about, a.detail].filter(Boolean).join(' · '), a.by].filter(Boolean).join('\n')}
          right={<AppText variant="caption" tone="muted">{agoWord(a.at).replace(' ago', '')}</AppText>}
          onPress={a.customerId ? () => nav.customer(a.customerId!) : undefined}
          chevron={false}
        />
      ))}
    </List>
  );
};
const KIND_ICON: Record<string, IconName> = { LEAD: 'target', MONEY: 'wallet', PAYOUT: 'banknote', GROUP: 'users', CASH: 'receipt', PHONE: 'smartphone', STAFF: 'idcard', LOAN: 'stamp' };

// ------------------------------------------------------- pending approvals ----
/** Short lines on Home; the whole card is on the Approvals screen. */
const Pending: React.FC<{ tasks: Task[]; total: number; title: string }> = ({ tasks, total, title }) => {
  const nav = useStaffNav();
  const [kind, setKind] = useState('');
  const shown = tasks.filter(t => !kind || taskInfo(t).label === kind);
  const all = () => nav.open('approvals', { kind });
  return (
    <>
      <Title link={total > 4 ? { label: `See all ${total}`, onPress: all } : undefined}>{title}</Title>
      <Kinds tasks={tasks} value={kind} onChange={setKind} />
      {tasks.length ? (
        <List>
          {shown.slice(0, 4).map(t => {
            const info = taskInfo(t);
            const note = noteText(t.note);
            const open = info.screen ? () => nav.push(info.screen!, taskParams(t)) : undefined;
            return (
              <Row
                key={`${t.type}${t.id}`}
                icon={info.icon as IconName}
                tone={info.tone}
                title={t.title}
                subtitle={`${t.amount ? `${whole(t.amount)} · ` : ''}${info.name}\n${agoWord(t.at)}${note ? `, ${note[0].toLowerCase()}${note.slice(1)}` : ''}`}
                right={open ? <Verb label={info.verb} onPress={open} /> : undefined}
                onPress={open}
              />
            );
          })}
          {shown.length > 4 ? <Link center onPress={all}>{`${shown.length - 4} more`}</Link> : null}
        </List>
      ) : <Empty good>No approval is pending.</Empty>}
    </>
  );
};

// ---------------------------------------------------------- needs attention ----
const Attention: React.FC<{ items: AttentionItem[] }> = ({ items }) => {
  const nav = useStaffNav();
  const call = useCall();
  const [every, setEvery] = useState(false);
  // A code this app does not know is left out.
  const list = items.flatMap(a => {
    const info = attentionInfo(a);
    return info ? [{ a, info }] : [];
  });
  if (!list.length) return null;
  return (
    <>
      <Title right={list.length}>Needs attention</Title>
      <List>
        {list.slice(0, every ? undefined : 5).map(({ a, info }, i) => (
          <Row
            key={`${a.code}${i}`}
            icon={info.icon as IconName}
            tone={info.tone}
            title={info.title}
            subtitle={info.text ?? undefined}
            right={a.code === 'CASH_OLD' && a.mobile ? <Verb label="Call" icon="phone" onPress={() => call(a.mobile!)} /> : info.open ? <Verb label="View" onPress={() => nav.open(info.open![0], info.open![1])} /> : undefined}
          />
        ))}
        {list.length > 5 ? <Link center onPress={() => setEvery(!every)}>{every ? 'Show less' : `${list.length - 5} more`}</Link> : null}
      </List>
    </>
  );
};

// ------------------------------------------------------------- day closing ----
const Closing: React.FC<{ closing: ClosingData }> = ({ closing }) => {
  const nav = useStaffNav();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const { meetings, cash, deposits, approvals } = closing;
  const rows: { label: string; done: number; of: number; left: string; open: [string, object?] }[] = [
    { label: 'Meetings closed', ...meetings, left: meetings.open.length ? meetings.open.slice(0, 3).join(', ') + (meetings.open.length > 3 ? ` and ${meetings.open.length - 3} more` : '') : 'All closed', open: ['collections'] },
    { label: 'Cash deposited by agents', ...cash, left: cash.holders.length ? cash.holders.map(h => `${h.name.split(' ')[0]} ${whole(h.amount)}`).join(', ') : 'No cash outside', open: ['branchCash'] },
    { label: 'Deposits verified', ...deposits, left: deposits.amount ? `${whole(deposits.amount)} to verify` : 'All verified', open: ['branchCash'] },
    { label: 'Collections approved', ...approvals, left: approvals.done < approvals.of ? `${approvals.of - approvals.done} groups left` : 'All approved', open: ['approvals', { kind: 'Collections' }] },
  ];
  const complete = rows.filter(r => r.done === r.of).length;
  return (
    <>
      <Title right={`${complete} of ${rows.length} complete`}>Day closing</Title>
      <List>
        {rows.map(r => (
          <Row
            key={r.label}
            title={r.label}
            subtitle={r.left}
            onPress={() => nav.open(r.open[0], r.open[1])}
            leading={(
              <View style={[s.ring, { borderColor: r.done === r.of ? themeColor.tone.success.solid : themeColor.borderStrong, backgroundColor: r.done === r.of ? themeColor.tone.success.bg : themeColor.cardColor }]}>
                {r.done === r.of ? <AppIcon name="check" size={16} color={themeColor.tone.success.fg} strokeWidth={2.4} /> : <AppText variant="caption" bold num>{r.done}/{r.of}</AppText>}
              </View>
            )}
          />
        ))}
      </List>
    </>
  );
};

// -------------------------------------------------------------- this month ----
const Month: React.FC<{ month: MonthFigures }> = ({ month }) => {
  const nav = useStaffNav();
  const b = month.month;
  return (
    <>
      <Title link={{ label: 'See all', onPress: () => nav.open('business') }}>This month</Title>
      <Card onPress={() => nav.open('business')} style={layout.sheet}>
        <View style={layout.between}>
          <View><AppText variant="caption" tone="muted">Paid out in {many(b.loans, 'loan')}</AppText><AppText variant="title" num>{formatINR(b.paidOut)}</AppText></View>
          <Growth m={month} />
        </View>
        <Cells columns={3} of={[['New customers', b.customers], ['Loans approved', b.approved], ['Running loans', month.running.loans]]} />
      </Card>
    </>
  );
};

const StaffHome: React.FC = () => {
  const user = useStaffUser();
  const nav = useStaffNav();
  const { may } = useMenu();
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const read = useRead('fetchHome');
  const home = read.data;
  const approves = may('sanctions:write') || may('collectionApprovals:edit');
  const tasks = home?.tasks;
  const calls = home?.leads?.dueToday ?? 0;
  const say = !home ? '' : tasks?.total ? `${many(tasks.total, approves ? 'approval' : 'task')} pending` : calls ? `${many(calls, 'lead')} to call today` : 'Nothing pending';
  const busy = !!tasks?.total || calls > 0;
  const m = home?.money;
  return (
    <ScreenLayout
      hideBack
      inkStatusBar
      onRefresh={read.reload}
      refreshing={read.loading && !!home}
      header={(
        <View style={s.header}>
          <View style={s.orbBig} />
          <View style={s.orbSmall} />
          <View style={layout.rowTop}>
            <Pressable accessibilityRole="button" accessibilityLabel="My profile" onPress={() => nav.push('account')}><Avatar name={user?.name ?? ''} size={44} chrome /></Pressable>
            <View style={layout.flex}>
              <AppText variant="h2" style={s.onInk} numberOfLines={1}>{user?.name}</AppText>
              <AppText variant="xs" style={s.muted} numberOfLines={1}>{[user?.role, user?.branch].filter(Boolean).join(', ')}</AppText>
            </View>
            <Pressable style={s.bell} accessibilityRole="button" accessibilityLabel={`Notifications, ${home?.unread ?? 0} new`} onPress={() => nav.push('news')}>
              <AppIcon name="bell" size={22} color={themeColor.white} />
              {home?.unread ? <View style={s.bellCount}><AppText variant="caption" bold num style={s.onInk}>{home.unread}</AppText></View> : null}
            </Pressable>
          </View>
          {say ? (
            <View style={s.state}>
              <View style={[s.stateTile, { backgroundColor: busy ? themeColor.appColor : themeColor.tone.success.solid }]}><AppIcon name={busy ? 'clock' : 'check'} size={18} color={themeColor.white} strokeWidth={2.4} /></View>
              <View style={layout.flex}>
                <AppText variant="h2" style={s.onInk} numberOfLines={1}>{say}</AppText>
                <AppText variant="xs" style={s.muted} numberOfLines={1}>{tasks?.late ? `${tasks.late} pending over 2 days` : busy ? 'Waiting for you' : 'You are all caught up'}</AppText>
              </View>
            </View>
          ) : null}
        </View>
      )}>
      <Load detail bones={<HomeBones />} read={read}>
        {h => (
          <>
            {h.missing.length ? <Row icon="alert" tone="warning" title={`Not loaded: ${h.missing.join(', ')}`} subtitle="Try again" onPress={read.reload} /> : null}
            {m ? <Slip c={{ collected: m.summary.received, left: m.summary.left + m.summary.missed, cash: m.summary.cash, upi: m.summary.upi, autopay: m.summary.autopay }} overdue={m.summary.overdue} onPress={() => nav.open('collections')} /> : null}
            {h.leads ? <LeadsToday leads={h.leads} /> : null}
            {h.tasks ? <Pending tasks={h.tasks.items} total={h.tasks.total} title={approves ? 'Pending approvals' : 'Pending tasks'} /> : null}
            {h.attention ? <Attention items={h.attention} /> : null}
            {may('disbursement:write') ? <PayoutWay /> : null}
            {m ? <Money money={m} /> : null}
            {h.closing ? <Closing closing={h.closing} /> : null}
            {h.agents ? <TeamToday agents={h.agents} /> : null}
            {h.files ? <Files files={h.files} /> : null}
            {h.month ? <Month month={h.month} /> : null}
          </>
        )}
      </Load>
    </ScreenLayout>
  );
};

export default StaffHome;
