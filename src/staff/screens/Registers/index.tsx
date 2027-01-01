import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppDatePicker, AppText, AppTextInput, BottomSheet, Card, ChipGroup, ConfirmDialog, IconName, SearchBar, StatusChip } from '../../../common/components';
import { ICONS } from '../../../common/components/AppIcon/icons';
import { formatINR, formatMoney } from '../../../common/utils/format';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { toApiDate } from '../../../reduxSaga/Helper/common/apiHelper';
import { ApplicationStatus, CreditStatus, LeaveCover as Cover, LeaveCovers } from '../../../reduxSaga/TypeRequest/branch';
import { useMenu, useRead, useSave, useSaving } from '../../api';
import { dateOf, dayWord, many } from '../../data/time';
import { Choice, Empty, End, Face, FileCard, Lines, List, Load, Page, PersonRow, Row, SheetBody, Title, layout, whole } from '../../kit';
import { useStaffNav } from '../../nav';

// The registers of the branch, to read: applications (154), loans at credit (155), groups (156), closed meetings (163), departments (164),
// staff KYC that waits (165), leave cover (166 to 168) and a setup list of the panel (169).

type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
const iconOf = (name?: string | null): IconName => (name && name in ICONS ? (name as IconName) : 'file');
/** Typing waits a moment before the server is asked. */
const useSettled = (text: string) => {
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const t = setTimeout(() => setSettled(text.trim()), 400);
    return () => clearTimeout(t);
  }, [text]);
  return settled;
};

const APPLICATION_TABS: [ApplicationStatus, string][] = [
  ['all', 'All'], ['draft', 'Draft'], ['submitted', 'Submitted'], ['sentBack', 'Sent back'], ['sanctioned', 'Approved'], ['disbursed', 'Paid out'], ['rejected', 'Rejected'], ['cancelled', 'Cancelled'],
];
/** 154. Every loan application with the count of each status. A card opens the customer's file; without that right, the loan file (104). */
export const Applications: React.FC = () => {
  const nav = useStaffNav();
  const { may } = useMenu();
  const [status, setStatus] = useState<ApplicationStatus>('all');
  const [q, setQ] = useState('');
  const [before, setBefore] = useState<number | undefined>();
  const words = useSettled(q);
  const read = useRead('fetchApplications', { status, q: words || undefined, before });
  const turn = (to: () => void) => { setBefore(undefined); to(); };
  return (
    <Page title="Loan applications" sub={read.data ? `${read.data.total} in all` : undefined} onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <SearchBar value={q} onChangeText={t => turn(() => setQ(t))} placeholder="Name, mobile or APP- number" />
      <Load read={read}>
        {list => (
          <>
            <ChipGroup scroll compact value={status} onChange={v => turn(() => setStatus(v as ApplicationStatus))} options={APPLICATION_TABS.map(([value, label]) => ({ value, label, count: list.counts[value] }))} />
            {before ? <AppButton variant="ghost" size="sm" title="Back to the newest" onPress={() => setBefore(undefined)} /> : null}
            {list.items.map(a => (
              <FileCard
                key={`${a.id}-${a.application?.id ?? 0}`}
                face={<Face name={a.name} />}
                name={a.name}
                sub={[a.application?.applicationNo, a.officer?.name, a.group?.name ?? a.center?.name].filter(Boolean).join(', ')}
                loan={a.amount != null ? formatINR(a.amount) : undefined}
                tone={a.chip.tone}
                icon={iconOf(a.chip.icon)}
                status={a.chip.label}
                task={a.stage}
                end={a.date ?? undefined}
                onPress={() => (may('leads:read') || !a.application ? nav.customer(a.id) : nav.push('loan', { id: a.application.id }))}
              />
            ))}
            {!list.items.length ? <Empty>{words ? `No application matches “${words}”.` : 'No application has this status.'}</Empty> : null}
            {list.nextCursor ? <AppButton variant="secondary" title="Show older" onPress={() => setBefore(list.nextCursor!)} /> : null}
          </>
        )}
      </Load>
    </Page>
  );
};

const nameOf = (x: string | { name: string } | null | undefined) => (typeof x === 'string' ? x : x?.name ?? null);
const CREDIT_TABS: [CreditStatus, string][] = [['waiting', 'Waiting'], ['sentBack', 'Sent back'], ['sanctioned', 'Approved'], ['rejected', 'Rejected']];
const CREDIT_TONE: Record<CreditStatus, Tone> = { waiting: 'warning', sentBack: 'info', sanctioned: 'success', rejected: 'danger' };
/** 155. The loans at credit, by decision. A line opens the loan file (104). */
export const Credit: React.FC = () => {
  const nav = useStaffNav();
  const [status, setStatus] = useState<CreditStatus>('waiting');
  const read = useRead('fetchCredit', status);
  return (
    <Page title="Credit approval" sub="Loans by decision" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <ChipGroup scroll compact value={status} onChange={v => setStatus(v as CreditStatus)} options={CREDIT_TABS.map(([value, label]) => ({ value, label }))} />
      <Load read={read}>
        {credit => (credit.items.length ? (
          <List>
            {credit.items.map(l => (
              <PersonRow
                key={l.id}
                name={l.customer.name}
                lines={[[l.applicationNo, l.product].filter(Boolean).join(', '), [nameOf(l.officer), nameOf(l.group) ?? nameOf(l.center)].filter(Boolean).join(', '), l.score != null ? `Score ${l.score}` : null]}
                right={<End amount={formatINR(l.sanctionedAmount ?? l.amount)} chip={{ label: l.at ? dateOf(l.at) : l.status, tone: CREDIT_TONE[status] }} />}
                onPress={() => nav.push('loan', { id: l.id })}
              />
            ))}
          </List>
        ) : <Empty good={status === 'waiting'}>{status === 'waiting' ? 'No loan waits for credit.' : 'No loan has this decision.'}</Empty>)}
      </Load>
    </Page>
  );
};

const GROUP_TABS = [['', 'All'], ['GRT requested,GRT scheduled', 'GRT waiting'], ['Active', 'Passed'], ['Forming,CGT', 'Forming'], ['GRT failed', 'Failed']] as const;
const GROUP_TONE: Record<string, Tone> = { Active: 'success', 'GRT requested': 'warning', 'GRT scheduled': 'info', 'GRT failed': 'danger' };
/** 156. Every group and where its test stands. A line opens the GRT screen (29, 109, 110). */
export const Groups: React.FC = () => {
  const nav = useStaffNav();
  const [status, setStatus] = useState('');
  const read = useRead('fetchGroups', status || undefined);
  return (
    <Page title="Groups & GRT" sub={read.data ? many(read.data.items.length, 'group') : undefined} onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <ChipGroup scroll compact value={status} onChange={setStatus} options={GROUP_TABS.map(([value, label]) => ({ value, label }))} />
      <Load read={read}>
        {groups => (groups.items.length ? (
          <List>
            {groups.items.map(g => {
              const day = g.grt?.scheduledFor ?? g.grt?.proposedFor;
              return (
                <PersonRow
                  key={g.id}
                  name={g.name}
                  lines={[[g.center?.name, g.officer].filter(Boolean).join(', '), `${many(g.memberCount, 'member')}${g.code ? `, ${g.code}` : ''}`, day && g.status !== 'Active' ? `GRT ${g.grt?.scheduledFor ? 'on' : 'asked for'} ${dayWord(day.slice(0, 10))}` : null]}
                  right={<StatusChip size="sm" keepCase tone={GROUP_TONE[g.status] ?? 'neutral'} label={g.statusText} />}
                  onPress={() => nav.push('grt', { groupId: g.id })}
                />
              );
            })}
          </List>
        ) : <Empty>No group has this status.</Empty>)}
      </Load>
    </Page>
  );
};

/** 163. The closed center meetings: money, attendance, and the cash against the receipts. A difference is red, with its reason. */
export const Meetings: React.FC = () => {
  const read = useRead('fetchMeetings');
  return (
    <Page title="Closed meetings" sub="Money, attendance and cash" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {meetings => (meetings.items.length ? (
          <>
            {meetings.items.map(m => (
              <Card key={`${m.centerId}-${m.date}`} style={layout.field}>
                <View style={layout.between}>
                  <View style={layout.flex}>
                    <AppText variant="body" bold numberOfLines={1}>{m.center}</AppText>
                    <AppText variant="xs" tone="muted">{[dayWord(m.date), m.officer?.name].filter(Boolean).join(', ')}</AppText>
                  </View>
                  <End amount={whole(m.collected)} chip={m.difference ? { label: `Cash ${m.difference < 0 ? 'short' : 'over'} ${formatMoney(Math.abs(m.difference))}`, tone: 'danger' } : { label: 'Cash matches', tone: 'success' }} />
                </View>
                {m.difference && m.reason ? <AppText variant="xs" tone="danger">{m.reason}</AppText> : null}
                <Lines of={[
                  ['Collected', `${whole(m.collected)} of ${whole(m.due)}`],
                  ['Paid', `${m.paid} of ${many(m.loans, 'loan')}${m.partial ? `, ${m.partial} in part` : ''}${m.notPaid ? `, ${m.notPaid} not paid` : ''}`],
                  ['Came', `${m.present} of ${many(m.members, 'member')}`, m.absent ? 'danger' : undefined],
                  ['Cash, UPI, Autopay', [m.byMode.cash, m.byMode.upi, m.byMode.autopay].map(whole).join(', ')],
                  ['Cash counted', `${formatMoney(m.cashCounted)} against ${formatMoney(m.cashReceipts)}`, m.difference ? 'danger' : undefined],
                ]} />
              </Card>
            ))}
          </>
        ) : <Empty>No meeting is closed yet.</Empty>)}
      </Load>
    </Page>
  );
};

/** 164. Every department with the branch's people in it. An active employee opens (135); another one is only shown. */
export const Departments: React.FC = () => {
  const nav = useStaffNav();
  const read = useRead('fetchDepartments');
  return (
    <Page title="Departments" sub={read.data ? many(read.data.total, 'employee') : undefined} onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {departments => (
          <>
            {departments.items.map(d => (
              <View key={d.id} style={layout.field}>
                <Title right={d.people.length}>{d.name}</Title>
                {d.people.length ? (
                  <List>
                    {d.people.map(p => {
                      const active = !p.status || p.status === 'Active';
                      return (
                        <PersonRow
                          key={p.id}
                          name={p.name}
                          lines={[[p.designation ?? p.role, p.code].filter(Boolean).join(', ')]}
                          badLine={p.blocked ? 'The login is stopped' : !active ? p.status : p.kycStatus && p.kycStatus !== 'Verified' ? `KYC ${p.kycStatus}` : null}
                          onPress={active ? () => nav.push('person', { id: p.id }) : undefined}
                          chevron={active}
                        />
                      );
                    })}
                  </List>
                ) : <AppText variant="xs" tone="muted">Nobody of this branch.</AppText>}
              </View>
            ))}
            {!departments.items.length ? <Empty>No department is set up.</Empty> : null}
          </>
        )}
      </Load>
    </Page>
  );
};

/** 165. New staff whose KYC waits for this person; a line opens their steps (139). */
export const StaffKycs: React.FC = () => {
  const nav = useStaffNav();
  const read = useRead('fetchStaffKycs');
  return (
    <Page title="My KYC approvals" sub="New staff who wait for you" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {kycs => (kycs.items.length ? (
          <List>
            {kycs.items.map(k => (
              <PersonRow
                key={k.id}
                name={k.name}
                lines={[[k.role_name, k.employee_code, k.branch_name].filter(Boolean).join(', '), [k.currentStep?.task_name, k.currentStep?.step_order && k.totalSteps ? `step ${k.currentStep.step_order} of ${k.totalSteps}` : null, k.currentStep?.created_at ? `since ${dayWord(k.currentStep.created_at)}` : null].filter(Boolean).join(', '), k.onBehalfOfName ? `In place of ${k.onBehalfOfName}` : null]}
                onPress={() => nav.push('staffKyc', { id: k.id })}
              />
            ))}
          </List>
        ) : <Empty good>No staff KYC waits for you.</Empty>)}
      </Load>
    </Page>
  );
};

const COVER: Record<string, { label: string; tone: Tone }> = {
  ACTIVE: { label: 'Now', tone: 'success' }, LATER: { label: 'Coming', tone: 'info' }, ENDED: { label: 'Over', tone: 'neutral' }, CANCELLED: { label: 'Ended early', tone: 'neutral' },
};
/** 167. Who is away, who stands in, from when to when. The lists are the server's. */
const NewCover: React.FC<{ covers: LeaveCovers; onClose: () => void; onDone: () => void }> = ({ covers, onClose, onDone }) => {
  const save = useSave();
  const saving = useSaving('addLeaveCover');
  const [away, setAway] = useState('');
  const [standIn, setStandIn] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const fromUser = covers.away.find(p => p.name === away);
  const toUser = covers.standIns.find(p => p.name === standIn);
  const ready = !!fromUser && !!toUser && fromUser.id !== toUser.id && !!from && !!to;
  return (
    <BottomSheet
      visible
      onClose={onClose}
      title="New leave cover"
      // The form stays open when the server says no (the dates overlap): the person corrects it.
      footer={<AppButton variant="primary" title="Set the cover" disabled={!ready} loading={saving} onPress={() => save('addLeaveCover', { fromUserId: fromUser!.id, toUserId: toUser!.id, fromDate: toApiDate(from), toDate: toApiDate(to), reason: reason.trim() || undefined }, { done: onDone })} />}>
      <SheetBody>
        <AppText variant="sm" tone="muted">The stand-in gets the staff KYC approvals. Loan, payout and cash approvals stay where they are.</AppText>
        <Choice label="Who is away" value={away} options={covers.away.map(p => p.name)} onChange={setAway} />
        <Choice label="Who stands in" value={standIn} options={covers.standIns.filter(p => p.id !== fromUser?.id).map(p => p.name)} onChange={setStandIn} />
        <AppDatePicker title="From" required value={from} minDate={new Date()} onChange={setFrom} />
        <AppDatePicker title="To (it ends by itself after this day)" required value={to} minDate={new Date()} onChange={setTo} />
        <AppTextInput title="Reason" optional maxLength={200} value={reason} onChangeText={setReason} />
      </SheetBody>
    </BottomSheet>
  );
};
/** 166 to 168. Who stands in for whom. New only with `canManage`, "End it" only with `canCancel`. */
export const LeaveCover: React.FC = () => {
  const toast = useToast();
  const save = useSave();
  const [adding, setAdding] = useState(false);
  const [ending, setEnding] = useState<Cover | null>(null);
  const read = useRead('fetchLeaveCovers');
  return (
    <Page
      title="Leave cover"
      sub="Who stands in for whom"
      onRefresh={read.reload}
      refreshing={read.loading && !!read.data}
      right={read.data?.canManage ? [{ icon: 'plus', onPress: () => setAdding(true) }] : undefined}>
      <Load read={read}>
        {covers => (
          <>
            {covers.items.map(c => {
              const state = COVER[c.state] ?? { label: c.state, tone: 'neutral' as const };
              return (
                <Card key={c.id} style={layout.field}>
                  <View style={layout.between}>
                    <View style={layout.flex}>
                      <AppText variant="body" bold>{`${c.standIn.name} for ${c.away.name}`}</AppText>
                      <AppText variant="xs" tone="muted">{`${dateOf(c.fromDate)} to ${dateOf(c.toDate)}`}</AppText>
                      <AppText variant="xs" tone="muted">{[c.reason, c.setBy ? `set by ${c.setBy}` : null].filter(Boolean).join(', ')}</AppText>
                    </View>
                    <StatusChip size="sm" keepCase tone={state.tone} label={state.label} />
                  </View>
                  {c.canCancel ? <AppButton size="sm" variant="secondary" title="End it" onPress={() => setEnding(c)} /> : null}
                </Card>
              );
            })}
            {!covers.items.length ? <Empty>No cover is set up.</Empty> : null}
            {adding ? <NewCover covers={covers} onClose={() => setAdding(false)} onDone={() => { setAdding(false); toast.show('Cover set'); read.reload(); }} /> : null}
            <ConfirmDialog
              visible={!!ending}
              title="End this cover?"
              message={ending ? `${ending.away.name} gets the staff KYC approvals back now.` : ''}
              confirmLabel="End it"
              tone="danger"
              onCancel={() => setEnding(null)}
              onConfirm={() => {
                const id = ending!.id;
                setEnding(null);
                save('cancelLeaveCover', id, { done: () => { toast.show('Cover ended'); read.reload(); }, refused: read.reload });
              }}
            />
          </>
        )}
      </Load>
    </Page>
  );
};

/** 169. One screen for every setup page of the panel in the menu (`list: true`): to read, with a search by name. */
export const SetupList: React.FC<{ route: { params: { key: string; label?: string } } }> = ({ route }) => {
  const { key, label } = route.params;
  const [q, setQ] = useState('');
  const words = useSettled(q);
  const read = useRead('fetchList', { key, q: words || undefined }, l => l.key === key);
  return (
    <Page title={read.data?.label ?? label ?? 'List'} sub={read.data ? `${read.data.total} in all` : undefined} onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <SearchBar value={q} onChangeText={setQ} placeholder="Search by name" />
      <Load read={read}>
        {list => (
          <>
            {list.items.length ? (
              <List>
                {list.items.map((i, n) => (
                  <Row
                    key={`${i.title}-${n}`}
                    title={i.title}
                    subtitle={i.text ?? undefined}
                    right={i.value != null || i.date ? <AppText variant="sm" tone="muted">{i.value != null ? String(i.value) : dateOf(i.date!)}</AppText> : undefined}
                    chevron={false}
                  />
                ))}
              </List>
            ) : <Empty>{words ? `Nothing matches “${words}”.` : 'This list is empty.'}</Empty>}
            {list.total > list.items.length ? <AppText variant="xs" tone="muted">{`${list.items.length} of ${list.total} shown. Search to find the others.`}</AppText> : null}
          </>
        )}
      </Load>
    </Page>
  );
};
