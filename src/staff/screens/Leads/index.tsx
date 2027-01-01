import React, { useState } from 'react';
import { View } from 'react-native';
import {
  AppButton, AppDatePicker, AppDropdown, AppIcon, AppText, AppTextInput, BottomSheet, Card, ChipGroup, FieldRow, InfoNote, SearchBar, SectionCard, SegmentedControl,
  StatusChip, Toggle,
} from '../../../common/components';
import { ToneName } from '../../../common/res/colors/theme.types';
import { formatINR } from '../../../common/utils/format';
import { useTheme } from '../../../common/utils/provider/themeProvider';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { leadIsOpen, stageInfo } from '../../../reduxSaga/Helper/branch/branchHelper';
import { fieldError, hasCode } from '../../../reduxSaga/Helper/common/apiHelper';
import { callState } from '../../../reduxSaga/Slice/common/apiStatus';
import { useAppSelector } from '../../../reduxSaga/Store';
import { Lead as LeadData, LeadBody, LeadFile, LeadLists } from '../../../reduxSaga/TypeRequest/branch';
import { ApiError } from '../../../reduxSaga/TypeRequest/common/apiTypes';
import { useMenu, useRead, useSave, useSaving } from '../../api';
import { dateOf, dayOff, isoDay, many, timeOf } from '../../data/time';
import { Choice, Empty, Face, FileCard, Foot, Lines, Link, List, Load, Page, PersonRow, Row, SheetBody, Title, Top, layout, useCall } from '../../kit';
import { useStaffNav } from '../../nav';
import { StepBar } from '../Home';

// Business leads (146 to 152): a new lead, calls and visits, then it goes to an agent, who makes the customer with the Aadhaar;
// or it is closed with a reason and can be opened again. The server moves the stage; the lists of the forms come from `lists`.

const dayWord = (iso: string) => ({ [dayOff(-1)]: 'yesterday', [dayOff(0)]: 'today', [dayOff(1)]: 'tomorrow' }[isoDay(new Date(iso))] || dateOf(iso).replace(/ \d{4}$/, ''));
const callText = (l: LeadData) => (!l.nextCallAt ? 'No call planned' : l.when === 'MISSED' ? `Call was due ${dayWord(l.nextCallAt)}` : `Call ${dayWord(l.nextCallAt)}, ${timeOf(l.nextCallAt)}`);
const WHEN_TONE: Record<string, ToneName> = { MISSED: 'danger', TODAY: 'warning', COMING: 'info' };

const LeadCard: React.FC<{ l: LeadData }> = ({ l }) => {
  const nav = useStaffNav();
  const open = leadIsOpen(l.stage);
  return (
    <FileCard
      onPress={() => nav.push('lead', { id: l.id })}
      tone={open && l.when ? WHEN_TONE[l.when] ?? 'info' : l.stage === 'CUSTOMER' ? 'success' : 'neutral'}
      face={<Face name={l.name} size={44} />}
      name={l.name}
      sub={`${l.village}, ${l.source.toLowerCase()}`}
      loan={formatINR(l.amount)}
      icon={open ? 'phone' : l.stage === 'CUSTOMER' ? 'checkCircle' : l.stage === 'GIVEN' ? 'send' : 'xCircle'}
      status={stageInfo(l.stage).label}
      task={open ? callText(l) : l.stage === 'CUSTOMER' ? 'Customer made' : l.stage === 'GIVEN' ? l.agent?.name ?? 'With an agent' : l.reason ?? ''}
    />
  );
};
const isDue = (l: LeadData) => leadIsOpen(l.stage) && (l.when === 'MISSED' || l.when === 'TODAY');

// ------------------------------------------------------------- the menu ----
export const Leads: React.FC = () => {
  const nav = useStaffNav();
  const { may } = useMenu();
  const read = useRead('fetchLeads');
  const writes = may('leads:write');
  const list = (filter: string) => () => nav.push('leadList', { filter });
  const add = () => nav.push('leadEdit');
  return (
    <Page
      title="Business leads"
      sub="People who want a loan"
      tabRight={writes ? <AppButton size="sm" variant="primary" icon="plus" title="New" onPress={add} /> : undefined}
      right={writes ? [{ icon: 'plus', onPress: add }] : undefined}
      onRefresh={read.reload}
      refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {leads => {
          const s = leads.summary;
          const due = leads.items.filter(isDue);
          const of = (stage: string) => leads.stages.find(x => x.stage === stage)?.count ?? 0;
          const most = Math.max(1, ...leads.stages.map(x => x.count));
          const from = leads.lists.sources.map(src => {
            const x = leads.items.filter(l => l.source === src);
            return { src, n: x.length, won: x.filter(l => l.stage === 'CUSTOMER').length };
          }).filter(x => x.n).sort((a, b) => b.n - a.n);
          return (
            <>
              <Top label="Loans wanted" sum={formatINR(s.openAmount)} sub={`by ${many(s.open, 'open lead')}`} facts={[['All leads', String(leads.items.length)], ['Customers made', String(s.customers)]]} />
              <List>
                <Row icon="phone" tone="warning" title="Calls due" subtitle={s.missed ? `${s.missed} missed` : 'today'} right={<AppText variant="h2" num>{s.dueToday + s.missed}</AppText>} onPress={list('due')} />
                <Row icon="users" tone="info" title="All leads" subtitle={`${s.open} open`} right={<AppText variant="h2" num>{leads.items.length}</AppText>} onPress={list('all')} />
                <Row icon="checkCircle" tone="success" title="Customers made" right={<AppText variant="h2" num>{s.customers}</AppText>} onPress={list('CUSTOMER')} />
                <Row icon="xCircle" tone="danger" title="Closed" subtitle="did not want it" right={<AppText variant="h2" num>{of('CLOSED')}</AppText>} onPress={list('CLOSED')} />
              </List>
              <Title link={due.length > 3 ? { label: `See all ${due.length}`, onPress: list('due') } : undefined}>Call now</Title>
              {due.slice(0, 3).map(l => <LeadCard key={l.id} l={l} />)}
              {!due.length ? <Empty good>No call is due today.</Empty> : null}
              <Title right="tap a stage">Leads by stage</Title>
              <Card>{leads.stages.map(x => <StepBar key={x.stage} label={stageInfo(x.stage).label} count={x.count} share={x.count / most} tone="warning" onPress={list(x.stage)} />)}</Card>
              {from.length ? (
                <>
                  <Title right="customers made">Lead sources</Title>
                  <Card>{from.map(x => <StepBar key={x.src} label={x.src} count={x.n} share={x.n / from[0].n} tone="warning" old={x.won ? `${x.won} of ${x.n} became customers` : undefined} />)}</Card>
                </>
              ) : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};

const DUE_PARTS: [string, string][] = [['Missed', 'MISSED'], ['Today', 'TODAY'], ['Coming', 'COMING']];
export const LeadList: React.FC<{ route: { params?: { filter?: string } } }> = ({ route }) => {
  const nav = useStaffNav();
  const { may } = useMenu();
  const [filter, setFilter] = useState(route.params?.filter ?? 'all');
  const [q, setQ] = useState('');
  const read = useRead('fetchLeads');
  return (
    <Page title="Leads" right={may('leads:write') ? [{ icon: 'plus', onPress: () => nav.push('leadEdit') }] : undefined} onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {leads => {
          const pick = (k: string) => leads.items.filter(l => (k === 'due' ? leadIsOpen(l.stage) : k === 'all' || l.stage === k));
          const words = q.trim().toLowerCase();
          const list = pick(filter).filter(l => `${l.name} ${l.mobile} ${l.village}`.toLowerCase().includes(words)).sort((a, b) => (a.nextCallAt ?? '9').localeCompare(b.nextCallAt ?? '9'));
          const parts: [string | null, LeadData[]][] = filter === 'due' ? DUE_PARTS.map(([t, k]) => [t, list.filter(l => l.when === k)]) : [[null, list]];
          return (
            <>
              <SearchBar value={q} onChangeText={setQ} placeholder="Name, mobile or village" />
              <ChipGroup scroll compact value={filter} onChange={setFilter} options={[['due', 'Calls'], ['all', 'All'], ...leads.stages.map(x => [x.stage, stageInfo(x.stage).label])].map(([k, label]) => ({ value: k, label, count: pick(k).length }))} />
              {parts.map(([t, of]) => (of.length ? (
                <View key={t || 'all'} style={layout.field}>
                  {t ? <Title right={many(of.length, 'call')}>{t}</Title> : null}
                  {of.map(l => <LeadCard key={l.id} l={l} />)}
                </View>
              ) : null))}
              {!list.length ? <Empty>{q ? `No lead matches “${q}”.` : 'No lead here.'}</Empty> : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};

// ------------------------------------------------------- new, or changed ----
// The day and time of the next call: between 09:00 and 19:00 and at most 90 days ahead, as the server takes it.
type Slot = { date: string; time: string };
const TIMES = ['09:30', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '18:30'];
const QUICK: [string, number][] = [['Today', 0], ['Tomorrow', 1], ['In 3 days', 3], ['In a week', 7]];
const toPicker = (iso: string) => iso.split('-').reverse().join('/');
const fromPicker = (ddmmyyyy: string) => ddmmyyyy.split('/').reverse().join('-');
/** The phone's own day and hour as the moment the server keeps (ISO, UTC). */
const callAt = (s: Slot) => new Date(`${s.date}T${s.time}:00`).toISOString();
const When: React.FC<{ value: Slot | null; onChange: (v: Slot) => void; error?: string }> = ({ value, onChange, error }) => {
  const d = new Date();
  const now = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const times = (date?: string) => (date === dayOff(0) ? TIMES.filter(t => t > now) : TIMES);
  const days = QUICK.map(([k, n]): [string, string] => [k, dayOff(n)]).filter(([, day]) => times(day).length);
  const set = (date: string) => onChange({ date, time: value && times(date).includes(value.time) ? value.time : times(date)[0] });
  const first = days[0][1];
  return (
    <View style={layout.field}>
      <ChipGroup value={days.find(([, day]) => day === value?.date)?.[0] ?? ''} onChange={k => set(days.find(([label]) => label === k)![1])} options={days.map(([k]) => ({ label: k, value: k }))} />
      <FieldRow>
        <AppDatePicker title="Day" value={value ? toPicker(value.date) : ''} minDate={new Date(`${first}T00:00:00`)} maxDate={new Date(`${dayOff(90)}T00:00:00`)} onChange={v => set(fromPicker(v))} isError={!!error} errorMessage={error} />
        <AppDropdown title="Time" sheetTitle="Time" value={value?.time} options={times(value?.date)} onSelect={time => onChange({ date: value?.date || first, time })} />
      </FieldRow>
    </View>
  );
};

const MOBILE = /^[6-9]\d{9}$/;
type Form = { name: string; mobile: string; village: string; amount: string; purpose: string; source: string; toldBy: string; next: Slot | null; agreed: boolean };
const EMPTY: Form = { name: '', mobile: '', village: '', amount: '', purpose: '', source: '', toldBy: '', next: null, agreed: false };
const formOf = (l: LeadFile): Form => ({ name: l.name, mobile: l.mobile, village: l.village, amount: String(l.amount), purpose: l.purpose, source: l.source, toldBy: l.toldBy ?? '', next: null, agreed: true });

/** 147 (new) and 149 (changed: only what changed is sent). A refused field shows the server's message under it; the form keeps what was typed. */
const LeadForm: React.FC<{ lists: LeadLists; was?: LeadFile }> = ({ lists, was }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const save = useSave();
  const key = was ? 'changeLead' : 'addLead';
  const saving = useSaving(key);
  const error = useAppSelector(s => callState(s.branch.status, key).error);
  const [f, setF] = useState<Form>(() => (was ? formOf(was) : EMPTY));
  const [refused, setRefused] = useState<ApiError | null>(null);
  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => {
    setRefused(null);
    setF(x => ({ ...x, [k]: v }));
  };
  const err = (field: string) => fieldError(refused, field);
  const amount = Number(f.amount);
  const why = f.name.trim().length < 2 ? 'Enter the name'
    : !MOBILE.test(f.mobile) ? 'Enter all 10 digits of the mobile, starting with 6, 7, 8 or 9'
      : !f.village.trim() ? 'Enter the village'
        : !(amount >= lists.amount.min && amount <= lists.amount.max) ? `Enter a loan from ${formatINR(lists.amount.min)} to ${formatINR(lists.amount.max)}`
          : !f.purpose ? 'Choose what the loan is for'
            : !f.source ? 'Choose where the lead came from'
              : !was && !f.next ? 'Choose the day of the first call'
                : !was && !f.agreed ? 'Tick that the person agrees to a call' : null;
  const submit = () => {
    const now: LeadBody = { name: f.name.trim(), mobile: f.mobile, village: f.village.trim(), amount, purpose: f.purpose, source: f.source, toldBy: f.source === 'Referral' ? f.toldBy.trim() : '' };
    const on = { quiet: (e: ApiError) => (e.fields ? (setRefused(e), true) : false) };
    if (was) {
      const before = formOf(was);
      const changed = Object.fromEntries(Object.entries(now).filter(([k, v]) => String(v) !== String(before[k as keyof Form] ?? '')));
      if (!Object.keys(changed).length) return nav.back();
      return save('changeLead', { leadId: was.id, ...changed }, { ...on, done: () => { toast.show('Saved'); nav.back(); } });
    }
    return save('addLead', { ...now, nextCallAt: callAt(f.next!), agreed: true }, { ...on, done: l => { toast.show(`Lead saved, call ${l.nextCallAt ? dayWord(l.nextCallAt) : 'later'}`); nav.replace('lead', { id: l.id }); } });
  };
  // This mobile is a lead already (409 LEAD_EXISTS): the message stands under the field.
  const taken = hasCode(refused ?? error, 'LEAD_EXISTS' as never) ? (refused ?? error)!.message : undefined;
  // The lead that has it, when it is in this person's list: one tap opens it.
  const same = useAppSelector(s => (taken ? s.branch.leads?.items.find(l => l.mobile === f.mobile && l.id !== was?.id) : undefined));
  return (
    <Page title={was ? 'Change the lead' : 'New lead'} sub={was?.name} closeIcon footer={<Foot note={why} actions={[{ label: was ? 'Save changes' : 'Save the lead', icon: 'check', disabled: !!why, loading: saving, onPress: submit }]} />}>
      <SectionCard icon="user" title="Person" titleStyle="bold" bodyStyle={layout.sheet}>
        <AppTextInput title="Name" required maxLength={80} value={f.name} onChangeText={set('name')} isError={!!err('name')} errorMessage={err('name')} />
        <AppTextInput title="Mobile" required prefix="+91" keyboardType="number-pad" maxLength={10} value={f.mobile} onChangeText={v => set('mobile')(v.replace(/\D/g, ''))} isError={!!(err('mobile') || taken)} errorMessage={err('mobile') || taken} />
        {same ? <Link onPress={() => nav.replace('lead', { id: same.id })}>{`Open the lead of ${same.name}`}</Link> : null}
        <AppTextInput title="Village" required maxLength={80} value={f.village} onChangeText={set('village')} isError={!!err('village')} errorMessage={err('village')} />
      </SectionCard>
      <SectionCard icon="wallet" title="Loan" titleStyle="bold" bodyStyle={layout.sheet}>
        <AppTextInput title="Amount wanted" required prefix="₹" keyboardType="number-pad" maxLength={8} value={f.amount} onChangeText={v => set('amount')(v.replace(/\D/g, ''))} isError={!!err('amount')} errorMessage={err('amount')} />
        <AppDropdown title="For" required value={f.purpose} options={lists.purposes} onSelect={set('purpose')} isError={!!err('purpose')} errorMessage={err('purpose')} />
      </SectionCard>
      <SectionCard icon="send" title="Where the lead came from" titleStyle="bold" bodyStyle={layout.sheet}>
        <ChipGroup value={f.source} onChange={set('source')} options={lists.sources.map(s => ({ label: s, value: s }))} />
        {err('source') ? <InfoNote tone="danger">{err('source')!}</InfoNote> : null}
        {f.source === 'Referral' ? <AppTextInput title="Told by" optional maxLength={80} value={f.toldBy} onChangeText={set('toldBy')} /> : null}
      </SectionCard>
      {!was ? (
        <SectionCard icon="phone" title="First call" titleStyle="bold" bodyStyle={layout.sheet}>
          <When value={f.next} onChange={set('next')} error={err('nextCallAt')} />
          <Toggle label="The person agrees to a call about a loan" value={f.agreed} onValueChange={set('agreed')} error={err('agreed')} />
        </SectionCard>
      ) : null}
    </Page>
  );
};
export const LeadEdit: React.FC<{ route: { params?: { id?: number } } }> = ({ route }) => {
  const id = route.params?.id;
  // The lists of the form come with the leads (146) for a new one, and with the lead itself (148) for a changed one.
  const lists = useRead('fetchLeads');
  const lead = useAppSelector(s => s.branch.lead);
  if (id) return lead?.id === id ? <LeadForm lists={lead.lists} was={lead} /> : <Page title="Change the lead" closeIcon><Empty>Open the lead again to change it.</Empty></Page>;
  return lists.data ? <LeadForm lists={lists.data.lists} /> : <Page title="New lead" closeIcon><Load read={lists}>{() => null}</Load></Page>;
};

// ------------------------------------------------------------- one lead ----
/** 150. What came of a call or a visit, and when the next one is. "Not interested" asks for the reason; it and "Wrong number" close the lead. */
const TalkSheet: React.FC<{ l: LeadFile; kind: 'CALL' | 'VISIT'; outcome?: string; onClose: () => void; onSaved: (now: LeadFile) => void }> = ({ l, kind: start, outcome: first = '', onClose, onSaved }) => {
  const save = useSave();
  const saving = useSaving('logLead');
  const [f, setF] = useState<{ kind: 'CALL' | 'VISIT'; outcome: string; note: string; reason: string; next: Slot | null }>({ kind: start, outcome: first, note: '', reason: '', next: null });
  const [refused, setRefused] = useState<ApiError | null>(null);
  const set = (patch: Partial<typeof f>) => {
    setRefused(null);
    setF(x => ({ ...x, ...patch }));
  };
  const outcomes = l.lists.outcomes[f.kind] ?? [];
  const ends = ['Not interested', 'Wrong number'].includes(f.outcome);
  const needsReason = f.outcome === 'Not interested';
  const why = !f.outcome ? 'Choose what came of it' : ends ? (needsReason && !f.reason ? 'Choose the reason' : null) : !f.next ? 'Choose the day of the next call' : null;
  const submit = () => save('logLead', {
    leadId: l.id, kind: f.kind, outcome: f.outcome, note: f.note.trim() || undefined,
    ...(ends ? (needsReason ? { reason: f.reason } : {}) : { nextCallAt: callAt(f.next!) }),
  }, { done: onSaved, refused: onClose, quiet: e => (e.fields ? (setRefused(e), true) : false) });
  return (
    <BottomSheet
      visible
      onClose={onClose}
      title={l.name}
      meta={<AppText variant="sm" bold num>{formatINR(l.amount)}</AppText>}
      footer={(
        <View style={layout.field}>
          {why ? <AppText variant="xs" tone="muted" style={layout.center}>{why}</AppText> : null}
          <AppButton variant={ends ? 'dangerSolid' : 'primary'} icon="check" title={ends ? 'Close the lead' : 'Save'} disabled={!!why} loading={saving} onPress={submit} />
        </View>
      )}>
      <SheetBody>
        <SegmentedControl options={[{ value: 'CALL', label: 'Call' }, { value: 'VISIT', label: 'Visit' }]} value={f.kind} onChange={v => set({ kind: v as 'CALL' | 'VISIT', ...((l.lists.outcomes[v as 'CALL' | 'VISIT'] ?? []).includes(f.outcome) ? {} : { outcome: '' }) })} />
        <Choice label="What came of it" value={f.outcome} options={outcomes} onChange={outcome => set({ outcome, reason: '' })} />
        {needsReason ? <Choice label="Reason" value={f.reason} options={l.lists.reasons} onChange={reason => set({ reason })} /> : null}
        <AppTextInput title="Note" optional multiline maxLength={500} value={f.note} onChangeText={note => set({ note })} />
        {f.outcome && !ends ? (<><AppText variant="sm" bold>Next call</AppText><When value={f.next} onChange={next => set({ next })} error={fieldError(refused, 'nextCallAt')} /></>) : null}
      </SheetBody>
    </BottomSheet>
  );
};

const EVENT_TONE: Record<string, ToneName> = { Interested: 'success', 'Not interested': 'danger', 'Wrong number': 'danger' };
export const Lead: React.FC<{ route: { params: { id: number } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const call = useCall();
  const save = useSave();
  const { may, menu } = useMenu();
  const { theme: { themeColor: c } } = useTheme();
  const { id } = route.params;
  const [asking, setAsking] = useState<{ kind: 'CALL' | 'VISIT'; outcome?: string } | null>(null); // the call or visit being written down
  const [giving, setGiving] = useState(false);
  const read = useRead('fetchLead', id, l => l.id === id);
  const busy = useSaving('giveLead', 'reopenLead');
  const l = read.data;
  const writes = may('leads:write');
  const open = !!l && leadIsOpen(l.stage);
  const give = { label: l?.stage === 'INTERESTED' ? 'Give to an agent' : 'Give to an agent now', icon: 'send' as const, disabled: busy, onPress: () => setGiving(true) };
  const record = { label: 'Record call or visit', icon: 'pen' as const, onPress: () => setAsking({ kind: 'CALL' }) };
  // Opened again: the first call is tomorrow morning.
  const reopen = () => save('reopenLead', { leadId: id, nextCallAt: new Date(`${dayOff(1)}T10:00:00`).toISOString() }, { done: () => toast.show('Open again, call tomorrow'), refused: read.reload });
  return (
    <Page
      title={l?.name ?? 'Lead'}
      sub={l ? `Lead, ${l.village}` : undefined}
      right={open && writes ? [{ icon: 'pen', onPress: () => nav.push('leadEdit', { id }) }] : undefined}
      onRefresh={read.reload}
      refreshing={read.loading && !!l}
      footer={!l || !writes ? undefined
        : open ? <Foot actions={l.stage === 'INTERESTED' ? [give] : [{ ...give, variant: 'secondary' }, record]} />
          : l.stage === 'CLOSED' ? <Foot actions={[{ label: 'Open the lead again', icon: 'refresh', variant: 'secondary', loading: busy, onPress: reopen }]} /> : undefined}>
      <Load detail read={read}>
        {lead => {
          const stage = stageInfo(lead.stage);
          return (
            <>
              <Top label="Wants" sum={formatINR(lead.amount)} sub={lead.purpose} />
              <Card><View style={layout.between}><AppText variant="sm" tone="muted">Stage</AppText><StatusChip keepCase tone={stage.tone} label={stage.label} /></View></Card>
              <Lines of={[['Mobile', `+91 ${lead.mobile}`], ['Village', lead.village], ['Came from', lead.toldBy ? `${lead.source}, ${lead.toldBy}` : lead.source], ['Added', `${dateOf(lead.addedAt)}${lead.addedBy ? `, ${lead.addedBy.name}` : ''}`], ['With agent', lead.agent?.name], ['Closed because', lead.reason]]} />
              {lead.stage === 'CUSTOMER' && lead.customerId ? <AppButton variant="secondary" icon="user" title="Open the customer" onPress={() => nav.customer(lead.customerId!)} /> : null}
              {/* Given to an agent: who may add customers starts the KYC. A customer made with this mobile turns the lead into CUSTOMER on the server. */}
              {(lead.stage === 'GIVEN' || (open && lead.mine)) && menu?.buttons.includes('newCustomer') ? (
                <>
                  <InfoNote>{`Take the Aadhaar of ${lead.name} and keep the mobile +91 ${lead.mobile}, which is filled in already: the lead then becomes a customer.`}</InfoNote>
                  <AppButton variant="primary" icon="userPlus" title="Start the KYC" onPress={() => nav.newCustomer(lead.mobile)} />
                </>
              ) : null}
              {open ? (
                <Card style={[layout.sheet, { borderColor: c.tone[lead.when ? WHEN_TONE[lead.when] ?? 'neutral' : 'neutral'].border }]}>
                  <View style={layout.rowTop}>
                    <AppIcon name="phone" size={20} />
                    <View style={layout.flex}>
                      <AppText variant="caps" tone="muted">{lead.when === 'MISSED' ? 'Missed call' : 'Next call'}</AppText>
                      <AppText variant="body" bold>{callText(lead)}</AppText>
                      {lead.events[0]?.note ? <AppText variant="xs" tone="muted">{lead.events[0].note}</AppText> : null}
                    </View>
                  </View>
                  {writes ? (
                    <View style={layout.three}>
                      {/* The call opens the sheet too: what came of it is written down at once. */}
                      <AppButton size="sm" variant="secondary" icon="phone" title="Call" containerStyle={layout.flex} onPress={() => { call(`+91${lead.mobile}`); setAsking({ kind: 'CALL' }); }} />
                      <AppButton size="sm" variant="secondary" icon="mapPin" title="Visit" containerStyle={layout.flex} onPress={() => setAsking({ kind: 'VISIT' })} />
                      <AppButton size="sm" variant="secondary" icon="x" title="Close" containerStyle={layout.flex} onPress={() => setAsking({ kind: 'CALL', outcome: 'Not interested' })} />
                    </View>
                  ) : null}
                </Card>
              ) : null}
              <Title right={lead.events.length ? many(lead.events.length, 'entry', 'entries') : null}>Calls and visits</Title>
              {lead.events.length ? (
                <List>
                  {lead.events.map(e => (
                    <Row key={e.id} icon={e.kind === 'CALL' ? 'phone' : e.kind === 'VISIT' ? 'mapPin' : 'pen'} tone={EVENT_TONE[e.outcome] ?? 'warning'} title={e.outcome} subtitle={[`${e.kind === 'CALL' ? 'Call' : e.kind === 'VISIT' ? 'Visit' : 'Note'}, ${dateOf(e.at)}, ${timeOf(e.at)}${e.by ? `, ${e.by}` : ''}`, e.note].filter(Boolean).join('\n')} />
                  ))}
                </List>
              ) : <Empty>Nobody has called yet.</Empty>}
              {giving ? (
                <BottomSheet visible onClose={() => setGiving(false)} title="Give to an agent">
                  <SheetBody>
                    <InfoNote>{`The agent calls ${lead.name}, takes the Aadhaar and starts the KYC.`}</InfoNote>
                    {lead.agents.length ? (
                      <List>
                        {lead.agents.map(a => (
                          <PersonRow key={a.id} name={a.name} onPress={() => { setGiving(false); save('giveLead', { leadId: id, agentId: a.id }, { done: () => toast.show(`${lead.name} given to ${a.name}`), refused: read.reload }); }} />
                        ))}
                      </List>
                    ) : <Empty>No agent of this branch sells group loans.</Empty>}
                  </SheetBody>
                </BottomSheet>
              ) : null}
              {asking ? <TalkSheet l={lead} {...asking} onClose={() => setAsking(null)} onSaved={now => { setAsking(null); toast.show(now.stage === 'CLOSED' ? 'Lead closed' : now.nextCallAt ? `Saved, next call ${dayWord(now.nextCallAt)}` : 'Saved'); }} /> : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};
