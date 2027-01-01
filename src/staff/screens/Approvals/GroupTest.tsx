import React, { useState } from 'react';
import { View } from 'react-native';
import { AppButton, AppDatePicker, AppDropdown, AppIcon, AppText, AppTextInput, BottomSheet, Card, FieldRow, SegmentedControl, StatusChip, Toggle } from '../../../common/components';
import { formatINR } from '../../../common/utils/format';
import { useTheme } from '../../../common/utils/provider/themeProvider';
import { useToast } from '../../../common/utils/provider/toastProvider';
import { apiDateToDate, fieldError, toApiDate } from '../../../reduxSaga/Helper/common/apiHelper';
import { callState } from '../../../reduxSaga/Slice/common/apiStatus';
import { useAppSelector } from '../../../reduxSaga/Store';
import { Group } from '../../../reduxSaga/TypeRequest/group/groupTypes';
import { useMenu, useRead, useSave, useSaving } from '../../api';
import { dateOf, many, sum, timeOf } from '../../data/time';
import { CheckRow, Foot, List, Load, OnlyLook, Page, PersonRow, SheetBody, Title, Top, layout } from '../../kit';
import { useStaffNav } from '../../nav';

// The group test (GRT). The group's file is API 29; its day is fixed with 109 and its result saved with 110.
// The questions come from `grtChecklist`: none is written here.

/** 08:00 to 18:00, as the server takes them. */
const TIMES = Array.from({ length: 21 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const when = (iso?: string | null) => (iso ? `${dateOf(iso)}, ${timeOf(iso)}` : '');
const sameDay = (iso?: string | null) => !!iso && new Date(iso).toDateString() === new Date().toDateString();
const two = (n: number) => String(n).padStart(2, '0');
const pickerDay = (d: Date) => `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`;

/** 109. From today to `cgt.grtDueBy`. */
const DaySheet: React.FC<{ g: Group; onClose: () => void; onDone: (g: Group) => void }> = ({ g, onClose, onDone }) => {
  const save = useSave();
  const saving = useSaving('scheduleGrt');
  const error = useAppSelector(s => callState(s.branch.status, 'scheduleGrt').error);
  const start = g.grt?.scheduledFor ?? g.grt?.proposedFor;
  const [day, setDay] = useState(start && new Date(start) > new Date() ? pickerDay(new Date(start)) : pickerDay(new Date()));
  const [time, setTime] = useState(start ? timeOf(start) : '11:00');
  return (
    <BottomSheet visible onClose={onClose} title="GRT date" footer={<AppButton variant="primary" icon="calendar" title={`Schedule ${day}, ${time}`} loading={saving} onPress={() => save('scheduleGrt', { groupId: g.id, date: toApiDate(day), time }, { done: onDone, quiet: e => !!e.fields })} />}>
      <SheetBody>
        <AppText variant="sm" tone="muted">The agent and the group are told.</AppText>
        <FieldRow>
          <AppDatePicker title="Date" value={day} minDate={new Date()} maxDate={apiDateToDate(g.cgt.grtDueBy)} onChange={setDay} isError={!!fieldError(error, 'date')} errorMessage={fieldError(error, 'date')} />
          <AppDropdown title="Time" sheetTitle="Time" value={time} options={[...new Set([...TIMES, time])].sort()} onSelect={setTime} isError={!!fieldError(error, 'time')} errorMessage={fieldError(error, 'time')} />
        </FieldRow>
      </SheetBody>
    </BottomSheet>
  );
};

const HEAD: Record<string, string> = { Requested: 'Requested for', Scheduled: 'Scheduled for', Passed: 'Passed', Failed: 'Did not pass' };

export const GroupTest: React.FC<{ route: { params: { groupId: number } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const { may } = useMenu();
  const { groupId } = route.params;
  const [sheet, setSheet] = useState(false);
  const read = useRead('fetchGroup', groupId, g => g.id === groupId);
  const g = read.data;
  const grt = g?.grt;
  const decides = may('sanctions:write') && (grt?.status === 'Requested' || grt?.status === 'Scheduled');
  const today = sameDay(grt?.scheduledFor);
  const scheduled = (now: Group) => {
    setSheet(false);
    toast.show(`${now.name}: GRT ${when(now.grt?.scheduledFor)}`);
  };
  const change = { label: grt?.status === 'Requested' ? 'Schedule' : 'Change date', variant: 'secondary' as const, onPress: () => setSheet(true) };
  return (
    <Page
      title={g?.name ?? 'GRT'}
      sub={g ? `GRT, ${g.center?.name ?? ""}` : undefined}
      onRefresh={read.reload}
      refreshing={read.loading && !!g}
      footer={!g || !decides ? undefined : grt?.status === 'Requested'
        ? <Foot note={grt.proposedFor ? `The agent asked for ${when(grt.proposedFor)}` : null} actions={[{ ...change, variant: undefined, icon: 'calendar' }]} />
        : <Foot note={today ? 'Hold it at the center, with every member there' : `Opens on ${when(grt?.scheduledFor)}`} actions={[change, { label: 'Start GRT', icon: 'stamp', disabled: !today, onPress: () => nav.push('grtHold', { groupId }) }]} />}>
      <Load detail read={read}>
        {group => (
          <>
            <Top
              label={HEAD[group.grt?.status ?? ''] ?? group.statusText}
              sum={group.grt?.status === 'Requested' ? when(group.grt.proposedFor) : group.grt?.status === 'Scheduled' ? when(group.grt.scheduledFor) : many(group.size.members, 'member')}
              sub={`${many(group.members.length, 'member')}, ${formatINR(sum(group.members, m => m.amount ?? 0))} asked in all`}
            />
            {group.grt?.status === 'Passed' ? <OnlyLook>The group is active. Its members now confirm their loans with the agent.</OnlyLook> : null}
            {group.grt?.status === 'Failed' ? <OnlyLook>{group.grt.remarks || group.nextAction.text}</OnlyLook> : null}
            {group.cgt.mode !== 'HIDDEN' && group.cgt.sessions.length ? (
              <>
                <Title>CGT</Title>
                <Card>
                  <View style={layout.three}>
                    {group.cgt.sessions.map(sn => (
                      <View key={sn.sessionNo} style={layout.wayItem}>
                        <StatusChip size="sm" tone={sn.status === 'Done' ? 'success' : 'warning'} label={sn.status} />
                        <AppText variant="sm" bold>CGT {sn.sessionNo}</AppText>
                        <AppText variant="caption" tone="muted">{sn.startedAt ? dateOf(sn.startedAt) : ''}</AppText>
                        <AppText variant="caption" tone="muted">{sn.present} of {sn.total} present</AppText>
                      </View>
                    ))}
                  </View>
                </Card>
              </>
            ) : null}
            <Title right={group.members.length}>Members</Title>
            <List>
              {group.members.map(m => (
                <PersonRow key={m.customerId} name={m.name} lines={[m.distanceM != null ? `${m.distanceM} m from the center` : null]} right={m.amount ? <AppText variant="sm" bold num>{formatINR(m.amount)}</AppText> : undefined} onPress={() => nav.customer(m.customerId)} chevron={false} />
              ))}
            </List>
            <Title>Checks</Title>
            <Card style={layout.sheet}>{group.checks.map(c => <CheckRow key={c.key} ok={c.status === 'passed'} open={c.status !== 'failed'} label={c.label} why={c.detail} />)}</Card>
            {sheet ? <DaySheet g={group} onClose={() => setSheet(false)} onDone={scheduled} /> : null}
          </>
        )}
      </Load>
    </Page>
  );
};

type Answer = { yes: string[]; result: 'Pass' | 'Fail' | null; why: string };
const flip = (list: string[], x: string) => (list.includes(x) ? list.filter(y => y !== x) : [...list, x]);

/** 110. Member by member, then the group's own checks. The server decides passed or failed (`status` Active = passed). */
export const HoldTest: React.FC<{ route: { params: { groupId: number } } }> = ({ route }) => {
  const nav = useStaffNav();
  const toast = useToast();
  const save = useSave();
  const saving = useSaving('saveGrt');
  const { theme: { themeColor: c } } = useTheme();
  const { groupId } = route.params;
  const read = useRead('fetchGroup', groupId, x => x.id === groupId);
  const [at, setAt] = useState(0); // the member who is asked now; after the last one the group's own checks
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [group, setGroup] = useState<string[]>([]);
  const [result, setResult] = useState<Group | null>(null);

  if (result) {
    const ok = result.status === 'Active';
    return (
      <Page title={result.name} sub="Result" footer={<Foot actions={[{ label: 'Back to Home', onPress: () => { toast.show(ok ? 'The agent and the members are told' : 'The agent is told'); nav.tab('home'); } }]} />}>
        <Card style={layout.empty}>
          <StatusChip size="lg" solid tone={ok ? 'success' : 'danger'} icon={ok ? 'check' : 'x'} label={ok ? 'Passed' : 'Failed'} />
          <AppText variant="h">{result.name}</AppText>
          <AppText variant="sm" tone="muted" style={layout.center}>{result.nextAction.text}</AppText>
        </Card>
      </Page>
    );
  }
  return (
    <Page title="GRT" sub={read.data?.name}>
      <Load detail read={read}>
        {g => {
          const list = g.grtChecklist ?? { group: [], member: [] };
          const m = g.members[at];
          const a: Answer = (m && answers[m.customerId]) || { yes: [], result: null, why: '' };
          const set = (patch: Partial<Answer>) => m && setAnswers(x => ({ ...x, [m.customerId]: { ...a, ...patch } }));
          const submit = () => save('saveGrt', {
            groupId,
            groupChecks: Object.fromEntries(list.group.map(q => [q.key, group.includes(q.key)])),
            members: g.members.map(x => {
              const ans = answers[x.customerId];
              return { customerId: x.customerId, result: ans.result!, answers: Object.fromEntries(list.member.map(q => [q.key, ans.yes.includes(q.key)])), ...(ans.result === 'Fail' ? { failReason: ans.why.trim() } : {}) };
            }),
          }, { done: setResult });
          return (
            <>
              <View style={layout.three} accessibilityLabel={`${Math.min(at + 1, g.members.length)} of ${g.members.length}`}>
                {[...g.members, null].map((x, i) => {
                  const failed = x ? answers[x.customerId]?.result === 'Fail' : false;
                  const tone = i < at ? c.tone[failed ? 'danger' : 'success'] : null;
                  return (
                    <View key={i} style={[layout.dot, { backgroundColor: tone ? tone.bg : i === at ? c.ink : c.surface3 }]}>
                      {i < at ? <AppIcon name={failed ? 'x' : 'check'} size={13} color={tone!.fg} strokeWidth={2.4} /> : x ? <AppText variant="caption" bold style={{ color: i === at ? c.white : c.textMuted }}>{i + 1}</AppText> : <AppIcon name="users" size={13} color={i === at ? c.white : c.textMuted} />}
                    </View>
                  );
                })}
              </View>
              {m ? (
                <>
                  <List><PersonRow name={m.name} lines={[m.amount ? `Asks for ${formatINR(m.amount)}` : null]} /></List>
                  <Title right={`${a.yes.length} of ${list.member.length}`}>Member questions</Title>
                  <Card style={layout.sheet}>{list.member.map(q => <Toggle key={q.key} label={q.label} value={a.yes.includes(q.key)} onValueChange={() => set({ yes: flip(a.yes, q.key) })} />)}</Card>
                  <SegmentedControl options={[{ value: 'Pass', label: 'Passed' }, { value: 'Fail', label: 'Failed' }]} value={a.result ?? ''} onChange={v => set({ result: v as 'Pass' | 'Fail', why: v === 'Pass' ? '' : a.why })} />
                  {a.result === 'Fail' ? <AppTextInput title="Why did the member fail?" required maxLength={200} helperText="The member leaves the group" value={a.why} onChangeText={why => set({ why })} /> : null}
                </>
              ) : (
                <>
                  <Title right={`${group.length} of ${list.group.length}`}>Group checks</Title>
                  <Card style={layout.sheet}>{list.group.map(q => <Toggle key={q.key} label={q.label} tag={q.required ? undefined : 'Optional'} value={group.includes(q.key)} onValueChange={() => setGroup(x => flip(x, q.key))} />)}</Card>
                </>
              )}
              <Foot
                note={m ? (a.result ? null : 'Choose passed or failed') : 'The result cannot be changed after it is sent'}
                actions={[
                  { label: 'Back', variant: 'secondary', onPress: () => (at ? setAt(at - 1) : nav.back()) },
                  m
                    ? { label: at + 1 < g.members.length ? 'Next member' : 'Group checks', disabled: !a.result || (a.result === 'Fail' && a.why.trim().length < 5), onPress: () => setAt(at + 1) }
                    : { label: 'Submit result', icon: 'stamp', loading: saving, onPress: submit },
                ]}
              />
            </>
          );
        }}
      </Load>
    </Page>
  );
};
