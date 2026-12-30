import React, { useEffect, useRef, useState } from 'react';
import { Switch, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import {
  ActionBar, AppDatePicker, AppDropdown, AppText, AppTextInput, Callout, Card, ListRow, NextStepCard, ScreenLayout, SectionCard,
  SegmentedControl, StatusChip,
} from '../../../../common/components';
import { formatDate, parseDate } from '../../../../common/components/AppDatePicker';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { getLocation, metresApart, placeFlags } from '../../../../common/utils/location';
import { fromApiDate, hasCode, isSessionError } from '../../../../reduxSaga/Helper/common/apiHelper';
import { cgtMode } from '../../../../reduxSaga/Helper/group/groupHelper';
import { groupRequests } from '../../../../reduxSaga/Slice/group/groupSlice';
import { ApiError } from '../../../../reduxSaga/TypeRequest/common/apiTypes';
import { TIMES } from '../../Center/CenterForm/const';
import { stageProps, STEP } from '../../const';
import FileGate from '../../Onboarding/FileGate';
import { useApiError } from '../../Onboarding/useOnboarding';
import { useGroupApi } from '../../useStageApi';

/** A held session may be written down up to this many days later. */
const LATE_DAYS = 7;
/** Lengths offered for a session written down afterwards: the branch's minimum (29 `cgt.minMinutes`) and longer. */
const lengthsFrom = (min: number) => [...new Set([min, ...[45, 60, 75, 90, 120].filter(n => n > min)])];

const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

/**
 * One CGT session of a server group (route param `groupId`): the timer starts when the screen opens, or "Already held" takes the
 * day, start and length of a session of the last 7 days; topics, attendance, notes; "Finish session" takes a GPS fix and sends POST /groups/:id/cgt (34). At least `cgt.minMinutes`, within 1 km of the
 * center, one a day. Done only with everyone present and every topic covered (else Incomplete: hold it again).
 */
const ApiCgtSession = () => {
  const navigation = useNavigation<any>();
  const groupId: number = useRoute<any>().params?.groupId;
  const toast = useToast();
  const onApiError = useApiError();
  const { dispatch, file, group: state, call } = useGroupApi();
  const g = state.group?.id === groupId ? state.group : null;
  const startedAt = useRef(new Date()).current;
  const [seconds, setSeconds] = useState(0);
  const [held, setHeld] = useState(false);
  const [date, setDate] = useState('');
  const [start, setStart] = useState('10:00');
  const [minutes, setMinutes] = useState('60');
  const [topics, setTopics] = useState<string[]>([]);
  const [absent, setAbsent] = useState<number[]>([]);
  const [notes, setNotes] = useState('');
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!g) dispatch(groupRequests.fetchGroup(groupId));
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.getTime()) / 1000)), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!g) {
    const read = call('fetchGroup');
    return <FileGate title="CGT session" loading={read.loading || !read.error} error={read.error} errorTitle="Could not load the group" onRetry={() => dispatch(groupRequests.fetchGroup(groupId))} />;
  }

  const minSeconds = g.cgt.minMinutes * 60;
  const lengths = lengthsFrom(g.cgt.minMinutes);
  // The length typed for a held session is never under the branch's minimum.
  const heldMinutes = Math.max(Number(minutes), g.cgt.minMinutes);
  // The session being saved: the running one, or the one written down afterwards.
  const day = parseDate(date);
  const [hh, mm] = start.split(':').map(Number);
  const from = held ? (day ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm) : null) : startedAt;
  const to = held ? (from ? new Date(from.getTime() + heldMinutes * 60000) : null) : new Date();
  const heldProblem = !from || !to ? 'Choose the day of the session' : to.getTime() > Date.now() ? 'The session must be over already' : undefined;
  const earliest = new Date(startedAt.getFullYear(), startedAt.getMonth(), startedAt.getDate() - LATE_DAYS);
  const short = !held && seconds < minSeconds;
  const sessionNo = g.cgt.next;

  const finish = async () => {
    if (!from || !to) return;
    setError(null);
    setLocating(true);
    let fix;
    try {
      fix = await getLocation();
    } catch (e) {
      setLocating(false);
      setError((e as Error).message);
      return;
    }
    setLocating(false);
    const flags = placeFlags(fix.mocked);
    // Checked on the phone, while the officer is still in the village (29 `center` and `cgt.maxDistanceM`). A test build's
    // place is made up, so it is left to the server.
    const center = g.center;
    if (!flags.testLocation && g.cgt.maxDistanceM && center?.latitude != null && center.longitude != null) {
      const away = metresApart(fix, { latitude: center.latitude, longitude: center.longitude });
      if (away > g.cgt.maxDistanceM) {
        setError(`You are ${away} m from the center. Save the session within ${g.cgt.maxDistanceM} m of it.`);
        return;
      }
    }
    dispatch(
      groupRequests.recordCgt(
        {
          startedAt: from.toISOString(),
          endedAt: to.toISOString(),
          topics,
          attendance: g.members.map(m => ({ customerId: m.customerId, present: !absent.includes(m.customerId) })),
          latitude: fix.latitude,
          longitude: fix.longitude,
          ...flags,
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
        {
          onSuccess: res => {
            toast.show(res.session?.message ?? `CGT ${res.session?.sessionNo ?? sessionNo} recorded`, {
              tone: res.session?.status === 'Done' && !res.session.restarted ? 'success' : 'warning',
            });
            navigation.goBack();
          },
          onError: (e: ApiError) => {
            if (isSessionError(e)) return;
            // The panel hid the training meanwhile: say so and show the group as it is now.
            if (hasCode(e, 'CGT_SWITCHED_OFF')) {
              toast.show(e.message, { tone: 'warning' });
              dispatch(groupRequests.fetchGroup(groupId));
              navigation.goBack();
              return;
            }
            setError(e.message);
            onApiError(e);
          },
        },
      ),
    );
  };

  if (cgtMode(g) === 'HIDDEN') {
    return (
      <ScreenLayout title="CGT" subtitle={g.name}>
        <Callout tone="info" icon="alert" title="This branch does not hold the training" description="Go back to the group and follow its next step." />
      </ScreenLayout>
    );
  }
  if (!sessionNo) {
    return (
      <ScreenLayout title="CGT" subtitle={g.name}>
        <Callout tone="success" icon="checkCircle" title="All three CGT sessions are done" description={g.cgt.grtDueBy ? `Request the GRT by ${fromApiDate(g.cgt.grtDueBy)}.` : undefined} />
      </ScreenLayout>
    );
  }

  // Opened from the center with no customer of this group: no onboarding step strip.
  const isMember = !!file && g.members.some(m => m.customerId === file.customer.id);
  return (
    <ScreenLayout
      title={`CGT ${sessionNo} of 3`}
      subtitle={`${isMember ? `Step ${STEP.group} of 10 · ` : ''}${g.name}`}
      stage={isMember ? stageProps(STEP.group) : undefined}
      footer={
        <ActionBar
          hint={held ? heldProblem ?? `${heldMinutes} minutes on ${date}` : short ? `At least ${g.cgt.minMinutes} minutes · ${clock(seconds)} so far` : `Session ${clock(seconds)}`}
          actions={[{ label: held ? 'Save session' : 'Finish session', icon: 'check', disabled: short || (held && !!heldProblem), loading: locating || call('recordCgt').loading, onPress: finish }]}
        />
      }>
      <NextStepCard
        title="Train the group"
        description={`Cover every topic with every member present. The GPS is taken when you finish: stay ${g.cgt.maxDistanceM ? `within ${g.cgt.maxDistanceM} m of` : 'at'} the center. The Branch Manager sees when it was filled in.`}
      />
      <SegmentedControl
        options={[{ label: 'Now', value: 'now' }, { label: 'Already held', value: 'held' }]}
        value={held ? 'held' : 'now'}
        onChange={v => setHeld(v === 'held')}
      />
      {held ? (
        <SectionCard title="When was it held?" icon="calendar">
          <AppDatePicker title="Day" required value={date} minDate={earliest} maxDate={startedAt} onChange={setDate} />
          <AppDropdown title="Started at" required sheetTitle="Started at" value={start} options={TIMES} onSelect={setStart} />
          <AppDropdown
            title="Length"
            required
            sheetTitle="Length"
            value={String(heldMinutes)}
            options={lengths.map(n => ({ label: `${n} minutes`, value: String(n) }))}
            onSelect={setMinutes}
          />
          <AppText variant="xs" tone="muted">{`Up to ${LATE_DAYS} days back (from ${formatDate(earliest)}). Save it at the center: the GPS is checked.`}</AppText>
        </SectionCard>
      ) : (
        <Card>
          <AppText variant="display" num>{clock(seconds)}</AppText>
          <AppText variant="xs" tone="muted">{`Started ${startedAt.toLocaleTimeString()} · minimum ${g.cgt.minMinutes} min`}</AppText>
        </Card>
      )}
      {error ? <Callout tone="danger" icon="alert" description={error} /> : null}
      <SectionCard title={`Topics · ${topics.length} of ${g.cgt.topics.length}`} icon="clipboard" flush>
        {g.cgt.topics.map((t, i) => {
          const on = topics.includes(t.code);
          return (
            <ListRow
              key={t.code}
              divider={i > 0}
              title={t.label}
              right={<Switch value={on} onValueChange={() => setTopics(cur => (on ? cur.filter(x => x !== t.code) : [...cur, t.code]))} />}
            />
          );
        })}
      </SectionCard>
      <SectionCard title={`Attendance · ${g.members.length - absent.length} of ${g.members.length}`} icon="users" flush>
        {g.members.map((m, i) => {
          const present = !absent.includes(m.customerId);
          return (
            <ListRow
              key={m.customerId}
              divider={i > 0}
              title={m.name}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <StatusChip label={present ? 'Present' : 'Absent'} tone={present ? 'success' : 'danger'} size="sm" />
                  <Switch value={present} onValueChange={() => setAbsent(cur => (present ? [...cur, m.customerId] : cur.filter(x => x !== m.customerId)))} />
                </View>
              }
            />
          );
        })}
      </SectionCard>
      <AppTextInput title="Notes" optional value={notes} onChangeText={setNotes} multiline />
    </ScreenLayout>
  );
};

export default ApiCgtSession;
