import React, { useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppDatePicker, AppIcon, AppText, AppTextInput, BottomSheet, Card, StatusChip, Toggle } from '../../../common/components';
import { formatINR } from '../../../common/utils/format';
import { useTheme } from '../../../common/utils/provider/themeProvider';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { stepLabel } from '../../../reduxSaga/Helper/branch/branchHelper';
import { toApiDate } from '../../../reduxSaga/Helper/common/apiHelper';
import { TeamMember, TeamPerson } from '../../../reduxSaga/TypeRequest/branch';
import { useRead, useSave, useSaving } from '../../api';
import { agoWord, dateOf, many } from '../../data/time';
import { Bar, Cells, Face, Lines, List, Load, MoneyRow, Page, PersonRow, Row, SheetBody, Three, Tiles, Title, layout, whole } from '../../kit';
import { useStaffNav } from '../../nav';

/** 134. The agents with their day, and the staff of the branch. Someone without users:read gets only their own team. */
export const Team: React.FC = () => {
  const nav = useStaffNav();
  const read = useRead('fetchTeam');
  return (
    <Page title="Team" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {team => (
          <>
            {team.missing.length ? <Row icon="alert" tone="warning" title={`Not loaded: ${team.missing.join(', ')}`} subtitle="Try again" onPress={read.reload} /> : null}
            <Title right={team.agents.length}>Agents</Title>
            {team.agents.map(a => (a.today ? (
              // `today` comes only to who may see the money.
              <Card key={a.id} onPress={() => nav.push('person', { id: a.id })} style={layout.field}>
                <View style={layout.rowTop}>
                  <Face name={a.name} />
                  <View style={layout.flex}><AppText variant="body" bold>{a.name}</AppText><AppText variant="xs" tone="muted">{a.today.meetings ? `${a.today.meetingsClosed} of ${many(a.today.meetings, 'meeting')} closed` : 'No meeting today'}</AppText></View>
                  {a.blocked ? <StatusChip size="sm" keepCase tone="danger" label="Login stopped" /> : <AppIcon name="chevRight" size={18} />}
                </View>
                <Bar m={a.today} />
                <View style={layout.between}>
                  <AppText variant="caption" tone="muted">{whole(a.today.received)} of {whole(a.today.due)}</AppText>
                  {a.cashInHand != null ? <AppText variant="caption" tone={a.cashFromEarlier ? 'danger' : 'muted'}>{whole(a.cashInHand)} cash in hand</AppText> : null}
                </View>
              </Card>
            ) : null))}
            {team.agents.some(a => !a.today) ? (
              <List>
                {team.agents.filter(a => !a.today).map(a => (
                  <PersonRow key={a.id} name={a.name} lines={[`${many(a.pendingFiles ?? 0, 'file')} waiting`, a.month ? `${formatINR(a.month.paidOut)} paid out this month` : null]} badLine={!!a.oldFiles && `${a.oldFiles} over 7 days`} onPress={() => nav.push('person', { id: a.id })} />
                ))}
              </List>
            ) : null}
            {team.staff.length ? (
              <>
                <Title right={team.staff.length}>Branch</Title>
                <List>{team.staff.map((s: TeamPerson) => <PersonRow key={s.id} name={s.name} lines={[s.role]} badLine={s.blocked && 'Login stopped'} onPress={() => nav.push('person', { id: s.id })} />)}</List>
              </>
            ) : null}
          </>
        )}
      </Load>
    </Page>
  );
};

/** 136. The ticked products and `otherProducts`, or those are taken away. */
const Products: React.FC<{ p: TeamMember; onClose: () => void; onDone: () => void }> = ({ p, onClose, onDone }) => {
  const save = useSave();
  const saving = useSaving('saveProducts');
  const [chosen, setChosen] = useState(() => (p.products ?? []).filter(x => x.chosen).map(x => x.id));
  return (
    <BottomSheet visible onClose={onClose} title="Loan products" footer={<AppButton variant="primary" title="Save" loading={saving} onPress={() => save('saveProducts', { userId: p.id, productIds: [...chosen, ...(p.otherProducts ?? []).map(x => x.id)] }, { done: onDone, refused: onClose })} />}>
      <SheetBody>
        {(p.products ?? []).map(x => <Toggle key={x.id} label={x.name} value={chosen.includes(x.id)} onValueChange={on => setChosen(on ? [...chosen, x.id] : chosen.filter(y => y !== x.id))} />)}
      </SheetBody>
    </BottomSheet>
  );
};

/** 137, 138. All open customers, applications and centers go to another agent of the branch. */
const HandOver: React.FC<{ p: TeamMember; onClose: () => void; onDone: (to: string) => void }> = ({ p, onClose, onDone }) => {
  const save = useSave();
  const saving = useSaving('handOver');
  const { theme: { themeColor: c } } = useTheme();
  const work = useRead('fetchOpenWork', p.id).data;
  const others = (useRead('fetchTeam').data?.agents ?? []).filter(a => a.id !== p.id && a.sells && !a.blocked);
  const [to, setTo] = useState<number | null>(null);
  const [reason, setReason] = useState('');
  return (
    <BottomSheet
      visible
      onClose={onClose}
      title="Hand over the work"
      footer={<AppButton variant="primary" title="Hand over" disabled={!to} loading={saving} onPress={() => save('handOver', { userId: p.id, toUserId: to!, reason: reason.trim() || undefined }, { done: () => onDone(others.find(a => a.id === to)!.name), refused: onClose })} />}>
      <SheetBody>
        <AppText variant="sm" tone="muted">{work ? `${many(work.customers, 'customer')}, ${many(work.applications, 'open application')} and ${many(work.centers, 'center')}` : 'All open customers, applications and centers'} of {p.name} go to:</AppText>
        <List>
          {others.map(a => <PersonRow key={a.id} name={a.name} lines={[a.code]} chevron={false} right={to === a.id ? <AppIcon name="checkCircle" size={20} color={c.tone.success.solid} /> : undefined} onPress={() => setTo(a.id)} />)}
        </List>
        <AppTextInput title="Reason" optional maxLength={200} value={reason} onChangeText={setReason} />
      </SheetBody>
    </BottomSheet>
  );
};

/** 98. Stops a login at once: until a day, or until it is allowed again. The person reads the reason. */
const StopLogin: React.FC<{ p: TeamMember; onClose: () => void; onDone: () => void }> = ({ p, onClose, onDone }) => {
  const save = useSave();
  const saving = useSaving('blockLogin');
  const [reason, setReason] = useState('');
  const [until, setUntil] = useState('');
  return (
    <BottomSheet
      visible
      onClose={onClose}
      title={`Stop the login of ${p.name}`}
      footer={<AppButton variant="dangerSolid" title="Stop the login" disabled={reason.trim().length < 5} loading={saving} onPress={() => save('blockLogin', { userId: p.id, reason: reason.trim(), until: until ? toApiDate(until) : undefined }, { done: onDone, refused: onClose })} />}>
      <SheetBody>
        <AppText variant="sm" tone="muted">They are logged out now.</AppText>
        <AppDatePicker title="Until (empty: until you allow it again)" value={until} minDate={new Date()} onChange={setUntil} />
        <AppTextInput title="Reason" required multiline maxLength={200} helperText="They read this in the app" value={reason} onChangeText={setReason} />
      </SheetBody>
    </BottomSheet>
  );
};

/** 135. One person of the branch: an agent with the day's money and files, anybody else with who they are. The Manage buttons are the server's `can`. */
export const Person: React.FC<{ route: { params: { id: number } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const save = useSave();
  const { id } = route.params;
  const [sheet, setSheet] = useState<'stop' | 'hand' | 'products' | null>(null);
  const read = useRead('fetchPerson', id, p => p.id === id);
  const p = read.data;
  const done = (text: string) => {
    setSheet(null);
    toast.show(text);
    read.reload();
  };
  return (
    <Page title={p?.name ?? 'Team'} sub={p ? [p.role, p.code].filter(Boolean).join(', ') : undefined} call={p?.mobile ?? undefined} onRefresh={read.reload} refreshing={read.loading && !!p}>
      <Load detail read={read}>
        {person => {
          const { can, today, month } = person;
          return (
            <>
              {person.blocked ? <Card><View style={layout.between}><AppText variant="sm" bold tone="danger">The login is stopped</AppText>{can.block ? <AppButton size="sm" variant="secondary" title="Allow again" onPress={() => save('unblockLogin', id, { done: () => done(`${person.name} can log in again`), refused: read.reload })} /> : null}</View></Card> : null}
              {today ? (
                <>
                  <Card style={layout.field}>
                    <Three m={today} />
                    <Bar m={today} />
                    <View style={layout.between}><AppText variant="caption" tone="muted">{today.loans ? `${today.paid} of ${today.loans} paid` : 'Nothing due today'}</AppText><AppText variant="caption" tone="muted">{today.meetings ? `${today.meetingsClosed} of ${many(today.meetings, 'meeting')} closed` : 'No meeting today'}</AppText></View>
                  </Card>
                  <Tiles of={[['Cash in hand', person.cashInHand != null ? whole(person.cashInHand) : '–', person.cashFromEarlier ? 'danger' : undefined], ['Overdue', whole(today.overdue), today.overdue ? 'danger' : undefined], ['Files waiting', person.pendingFiles ?? 0]]} />
                </>
              ) : person.cashInHand != null ? (
                // No money of today for this agent (nothing is due): the cash they hold still shows.
                <Tiles of={[['Cash in hand', whole(person.cashInHand), person.cashFromEarlier ? 'danger' : undefined], ['Files waiting', person.pendingFiles ?? 0], ['Old files', person.oldFiles ?? 0, person.oldFiles ? 'danger' : undefined]]} />
              ) : null}
              {person.centers?.length ? (
                <>
                  <Title>Centers today</Title>
                  <Card>
                    {person.centers.map(c => <MoneyRow key={c.id} name={c.name} right={c.missed + c.left ? `${whole(c.missed + c.left)} left` : 'All in'} bar={<Bar m={c} />} left={`${c.paid} of ${c.loans} paid`} end={c.time ?? undefined} onPress={() => nav.push('members', { centerId: c.id, name: c.name })} />)}
                  </Card>
                </>
              ) : null}
              {person.files?.length ? (
                <>
                  <Title right={person.pendingFiles ?? person.files.length}>Pending files</Title>
                  <List>
                    {person.files.slice(0, 5).map(f => <PersonRow key={f.customerId} name={f.name} lines={[`${stepLabel(f.step)}: ${f.pending}`]} right={<AppText variant="caption" tone={f.days > 7 ? 'danger' : 'muted'}>{many(f.days, 'day')}</AppText>} onPress={() => nav.customer(f.customerId)} chevron={false} />)}
                  </List>
                </>
              ) : null}
              {month ? (<><Title>This month</Title><Card><Cells columns={3} of={[['Paid out', formatINR(month.paidOut)], ['Loans', month.loans], ['New customers', month.customers]]} /></Card></>) : null}
              {!person.sells ? <Lines of={[['Role', person.role], ['Staff ID', person.code], ['Mobile', person.mobile], ['Branch', person.branch]]} /> : null}
              {person.office ? (
                <>
                  <Title>In the office</Title>
                  <Lines of={[
                    ['Designation', person.office.designation], ['Department', person.office.department],
                    ['Reports to', typeof person.office.reportsTo === 'string' ? person.office.reportsTo : person.office.reportsTo?.name], ['Email', person.office.email],
                    ['Joined', person.office.joinedOn ? dateOf(person.office.joinedOn.slice(0, 10)) : null], ['Last login', person.office.lastLoginAt ? agoWord(person.office.lastLoginAt) : null],
                  ]} />
                </>
              ) : null}
              {can.products || can.handOver || can.block ? (
                <>
                  <Title>Manage</Title>
                  <List>
                    {can.products ? <Row icon="briefcase" title="Loan products" subtitle={(person.products ?? []).filter(x => x.chosen).map(x => x.name).join(', ') || 'None chosen'} onPress={() => setSheet('products')} /> : null}
                    {can.handOver ? <Row icon="repeat" title="Hand over the work" subtitle="Customers and centers to another agent" onPress={() => setSheet('hand')} /> : null}
                    {can.block && !person.blocked ? <Row icon="lock" tone="danger" title="Stop the login" subtitle="Logged out at once, until a day or for good" onPress={() => setSheet('stop')} /> : null}
                  </List>
                </>
              ) : null}
              {sheet === 'products' ? <Products p={person} onClose={() => setSheet(null)} onDone={() => done('Saved')} /> : null}
              {sheet === 'hand' ? <HandOver p={person} onClose={() => setSheet(null)} onDone={to => done(`Work handed over to ${to}`)} /> : null}
              {sheet === 'stop' ? <StopLogin p={person} onClose={() => setSheet(null)} onDone={() => done(`${person.name} is logged out`)} /> : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};
